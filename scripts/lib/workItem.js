// Validation and construction of work-item identifiers.
//
// Two accepted forms:
//   - Jira issue key:  PROJECT-123   (uppercase project key, dash, number)
//   - Local run id:    local-<slug>-<YYYYMMDDHHMMSSmmm>
//
// Local run ids are assigned by this tool (see makeLocalRunId) rather than
// typed by a user, which keeps the directory name safe for the filesystem
// and prevents path traversal via an attacker-controlled brief/title.

const JIRA_KEY_RE = /^[A-Z][A-Z0-9]{1,9}-\d+$/;
const LOCAL_ID_RE = /^local-[a-z0-9]+(?:-[a-z0-9]+)*-\d{14,17}$/;

export class WorkItemValidationError extends Error {}

/**
 * Parse and validate a work-item id supplied by a caller.
 * Throws WorkItemValidationError if the id is neither a valid Jira key
 * nor a previously assigned local run id.
 */
export function parseWorkItemId(raw) {
  const id = String(raw ?? '').trim();
  if (!id) {
    throw new WorkItemValidationError('Work item id must not be empty.');
  }
  if (id.length > 64) {
    throw new WorkItemValidationError('Work item id is too long (max 64 characters).');
  }
  if (JIRA_KEY_RE.test(id)) {
    return { type: 'jira', id };
  }
  if (LOCAL_ID_RE.test(id)) {
    return { type: 'local', id };
  }
  throw new WorkItemValidationError(
    `"${id}" is not a valid Jira issue key (e.g. PROJ-123) or a local run id ` +
      '(e.g. local-dark-mode-toggle-20261211103000). Use makeLocalRunId() to ' +
      'create a local run id instead of inventing one.'
  );
}

/** Slugify a free-text title into the slug segment of a local run id. */
export function slugify(text) {
  const slug = String(text ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return slug || 'brief';
}

/** Assign a new, safe local run id for a feature brief with no Jira key. */
export function makeLocalRunId(title, now = new Date()) {
  const slug = slugify(title);
  const stamp =
    now.getUTCFullYear().toString() +
    String(now.getUTCMonth() + 1).padStart(2, '0') +
    String(now.getUTCDate()).padStart(2, '0') +
    String(now.getUTCHours()).padStart(2, '0') +
    String(now.getUTCMinutes()).padStart(2, '0') +
    String(now.getUTCSeconds()).padStart(2, '0');
  return `local-${slug}-${stamp}`;
}

export function isJiraKey(id) {
  return JIRA_KEY_RE.test(id);
}
