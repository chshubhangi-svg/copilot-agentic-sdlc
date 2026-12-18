// Filesystem layout for a single SDLC run. All paths are derived from a
// validated work-item id (see workItem.js) so callers never build paths
// from unvalidated, user-controlled strings.

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseWorkItemId } from './workItem.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(__dirname, '..', '..');
export const ARTIFACTS_ROOT = path.join(REPO_ROOT, 'artifacts');

export function runRoot(workItemId) {
  const { id } = parseWorkItemId(workItemId);
  return path.join(ARTIFACTS_ROOT, id);
}

export function stageDir(workItemId, stageKey) {
  return path.join(runRoot(workItemId), stageKey);
}

export function statePath(workItemId, fileName) {
  return path.join(runRoot(workItemId), '.state', fileName);
}

export function checkpointPath(workItemId) {
  return statePath(workItemId, 'checkpoint.json');
}

export function historyPath(workItemId) {
  return statePath(workItemId, 'history.jsonl');
}

export function publishApprovalPath(workItemId) {
  return statePath(workItemId, 'publish-approval.json');
}
