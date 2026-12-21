const text = (maxLength, description) => ({ type: 'string', minLength: 1, maxLength, description });
const integer = (minimum, maximum) => ({ type: 'integer', minimum, maximum });
const issueKey = { ...text(64, 'Jira issue key, e.g. SCRUM-1.'), pattern: '^[A-Z][A-Z0-9_]*-[0-9]+$' };
const limit = { ...integer(1, 50), default: 10 };
const cursor = text(4096, 'Pagination token from the previous result.');
const issuePath = (key) => `/rest/api/3/issue/${key}`;

function tool(name, description, product, properties, required, request) {
  return {
    definition: {
      name, description,
      inputSchema: { type: 'object', properties, required, additionalProperties: false },
      annotations: { readOnlyHint: true },
    },
    product, request,
  };
}

const tools = new Map([
  tool('jira_get_issue', 'Read a Jira issue, including its description, linked issues and visible custom fields.', 'JIRA',
    { issueKey }, ['issueKey'], (a) => [issuePath(a.issueKey)]),
  tool('jira_list_comments', 'Read a page of Jira issue comments. Use startAt, maxResults and total from the response to paginate.', 'JIRA',
    { issueKey, startAt: integer(0, 2147483647), limit }, ['issueKey'],
    (a) => [`${issuePath(a.issueKey)}/comment`, { startAt: a.startAt ?? 0, maxResults: a.limit ?? 10 }]),
  tool('jira_search_issues', 'Search Jira issues with JQL. Pass nextPageToken to continue.', 'JIRA',
    { jql: text(2048, 'A bounded JQL query, e.g. project = SCRUM.'), limit, nextPageToken: cursor }, ['jql'],
    (a) => ['/rest/api/3/search/jql', { jql: a.jql, maxResults: a.limit ?? 10, nextPageToken: a.nextPageToken, fields: 'summary,status,issuetype' }]),
  tool('confluence_get_page', 'Read a Confluence page by numeric ID, with its body in storage format.', 'CONFLUENCE',
    { pageId: { ...text(32, 'Numeric page ID from a Confluence page link.'), pattern: '^[0-9]+$' } }, ['pageId'],
    (a) => [`/wiki/api/v2/pages/${a.pageId}`, { 'body-format': 'storage' }]),
  tool('confluence_search_pages', 'Search Confluence pages by text. Pass the returned nextCursor as cursor to continue.', 'CONFLUENCE',
    { query: text(300, 'Text to search for in Confluence pages.'), limit, cursor }, ['query'],
    (a) => ['/wiki/rest/api/content/search', {
      cql: `type = page AND text ~ "${a.query.replace(/[\\"]/g, '\\$&')}"`,
      limit: a.limit ?? 10, cursor: a.cursor,
    }]),
].map((entry) => [entry.definition.name, entry]));

export const toolDefinitions = [...tools.values()].map(({ definition }) => definition);

export class AtlassianToolError extends Error {}

function validateArguments(args, schema) {
  if (!args || typeof args !== 'object' || Array.isArray(args)) {
    throw new AtlassianToolError('Tool arguments must be an object.');
  }
  for (const key of schema.required) {
    if (!Object.hasOwn(args, key)) throw new AtlassianToolError(`Missing argument: ${key}.`);
  }
  for (const [key, value] of Object.entries(args)) {
    if (!Object.hasOwn(schema.properties, key)) throw new AtlassianToolError('Unexpected tool argument.');
    const rule = schema.properties[key];
    const valid = rule.type === 'string'
      ? typeof value === 'string' && value.trim() !== '' && value.length <= rule.maxLength
        && (!rule.pattern || new RegExp(rule.pattern).test(value))
      : Number.isInteger(value) && value >= rule.minimum && value <= rule.maximum;
    if (!valid) throw new AtlassianToolError(`Invalid argument: ${key}.`);
  }
}

const placeholders = new Set([
  'https://your-domain.atlassian.net', 'https://your-domain.atlassian.net/wiki',
  'you@example.com', 'your-atlassian-api-token', 'your-jira-api-token', 'your-confluence-api-token',
]);

function parseUrl(value, base) {
  try {
    return new URL(value, base);
  } catch (error) {
    if (!(error instanceof TypeError)) throw error;
    return null;
  }
}

function configuration(product, env) {
  const get = (suffix) => [env[`${product}_${suffix}`], env[`ATLASSIAN_${suffix}`]]
    .map((value) => value?.trim())
    .find((value) => value && !placeholders.has(value));
  const url = get('URL');
  const username = get('USERNAME');
  const token = get('API_TOKEN');
  if (!url || !username || !token) {
    throw new AtlassianToolError(`${product} not configured: set URL, USERNAME and API_TOKEN for ${product} or ATLASSIAN.`);
  }
  const site = parseUrl(url);
  if (!site || site.protocol !== 'https:' || !/^[a-z0-9-]+\.atlassian\.net$/.test(site.hostname)
      || site.username || site.password || site.port || site.search || site.hash
      || !/^\/(?:wiki\/?)?$/.test(site.pathname)) {
    throw new AtlassianToolError(`${product} configuration requires an HTTPS Atlassian Cloud site URL.`);
  }
  return { origin: site.origin, authorization: `Basic ${Buffer.from(`${username}:${token}`).toString('base64')}` };
}

const httpHints = {
  400: 'check the request arguments or search query',
  401: 'check the configured email and API token',
  403: 'check product and resource permissions',
  404: 'resource not found or not visible to the configured account',
  429: 'rate limit reached; wait before retrying',
};

export async function callAtlassianTool(name, args, { env = process.env, fetchImpl = fetch } = {}) {
  const entry = tools.get(name);
  if (!entry) throw new AtlassianToolError('Unknown Atlassian tool.');
  validateArguments(args, entry.definition.inputSchema);
  const { product } = entry;
  const { origin, authorization } = configuration(product, env);
  const [path, query] = entry.request(args);
  const url = new URL(path, origin);
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined) url.searchParams.set(key, value);
  }

  const signal = AbortSignal.timeout(15_000);
  let response;
  try {
    response = await fetchImpl(url, {
      method: 'GET', redirect: 'manual', signal,
      headers: { Accept: 'application/json', Authorization: authorization },
    });
  } catch {
    throw new AtlassianToolError(`${product} fetch failed: ${signal.aborted ? 'request timed out' : 'network or TLS error'}.`);
  }
  if (!response.ok) {
    await response.body?.cancel();
    const hint = response.status >= 300 && response.status < 400
      ? 'redirects are not followed; check the configured site URL'
      : httpHints[response.status];
    throw new AtlassianToolError(`${product} fetch failed (HTTP ${response.status})${hint ? `: ${hint}` : ''}.`);
  }
  let data;
  try {
    data = await response.json();
  } catch {
    throw new AtlassianToolError(`${product} fetch failed: ${signal.aborted ? 'request timed out' : 'invalid or unreadable JSON response'}.`);
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new AtlassianToolError(`${product} fetch failed: expected a JSON object.`);
  }
  if (name === 'confluence_search_pages') {
    // Extract the cursor only. Never send credentials to a URL from a response.
    const next = data._links?.next;
    const nextCursor = typeof next === 'string' ? parseUrl(next, url)?.searchParams.get('cursor') : null;
    if (nextCursor) return { ...data, nextCursor };
  }
  return data;
}
