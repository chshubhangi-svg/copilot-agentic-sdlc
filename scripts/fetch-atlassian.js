// Fetches Jira/Confluence source material through the Atlassian Cloud REST
// API (GET only) and saves it under artifacts/{work-item-id}/sources/ so the
// Requirements Agent can read it without any MCP server or terminal.
// Credentials come from the git-ignored .env (see .env.example).

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { AtlassianToolError, callAtlassianTool } from './lib/atlassianRest.js';
import { REPO_ROOT, runRoot } from './lib/paths.js';

const USAGE = `Usage: node scripts/fetch-atlassian.js <work-item-id> [options]
  --confluence-page <id>     Fetch a Confluence page by numeric id (repeatable)
  --confluence-search <text> Search Confluence pages by text (repeatable)
Always fetches the Jira issue and its comments. Output: artifacts/<id>/sources/`;

function loadEnvFile(file) {
  if (!existsSync(file)) return;
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const match = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/.exec(line);
    if (!match || match[1] in process.env) continue;
    process.env[match[1]] = match[2].replace(/^(['"])(.*)\1$/, '$2');
  }
}

function parseArgs(argv) {
  const [workItemId, ...rest] = argv;
  const pages = [];
  const searches = [];
  for (let i = 0; i < rest.length; i += 2) {
    const value = rest[i + 1];
    if (value === undefined) throw new Error(`Missing value for ${rest[i]}.`);
    if (rest[i] === '--confluence-page') pages.push(value);
    else if (rest[i] === '--confluence-search') searches.push(value);
    else throw new Error(`Unknown option: ${rest[i]}.`);
  }
  return { workItemId, pages, searches };
}

async function main() {
  if (process.argv.length < 3) {
    console.error(USAGE);
    process.exit(2);
  }
  const { workItemId, pages, searches } = parseArgs(process.argv.slice(2));
  loadEnvFile(path.join(REPO_ROOT, '.env'));
  const outDir = path.join(runRoot(workItemId), 'sources');
  mkdirSync(outDir, { recursive: true });

  const jobs = [
    ['jira-issue.json', 'jira_get_issue', { issueKey: workItemId }],
    ['jira-comments.json', 'jira_list_comments', { issueKey: workItemId, limit: 50 }],
    ...pages.map((pageId) => [`confluence-page-${pageId}.json`, 'confluence_get_page', { pageId }]),
    ...searches.map((query, i) => [`confluence-search-${i + 1}.json`, 'confluence_search_pages', { query }]),
  ];

  let failed = 0;
  for (const [file, tool, args] of jobs) {
    try {
      const data = await callAtlassianTool(tool, args);
      writeFileSync(path.join(outDir, file), `${JSON.stringify(data, null, 2)}\n`);
      console.log(`fetched      ${file}`);
    } catch (error) {
      if (!(error instanceof AtlassianToolError)) throw error;
      failed++;
      console.log(`fetch-failed ${file}: ${error.message}`);
    }
  }
  process.exitCode = failed ? 1 : 0;
}

main().catch((error) => {
  console.error(error.message);
  process.exit(2);
});
