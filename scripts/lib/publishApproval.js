// Publish approval is deliberately separate from stage approval: approving
// the pr-preparation stage only accepts the *drafted* title/description.
// Actually publishing (creating a real draft PR / pushing a branch) needs
// a second, explicit approval recorded here.

import fs from 'node:fs';
import path from 'node:path';
import { publishApprovalPath } from './paths.js';
import { readCheckpoint } from './checkpoint.js';
import { STATUSES } from './stages.js';

function ensureDir(filePath) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
}

export function readPublishApproval(workItemId) {
  const file = publishApprovalPath(workItemId);
  if (!fs.existsSync(file)) {
    return { workItemId, approved: false, approvedAt: null };
  }
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

/** Record explicit approval to publish. Requires the pr-preparation stage to already be approved. */
export function approvePublish(workItemId) {
  const checkpoint = readCheckpoint(workItemId);
  const prStageApproved =
    checkpoint && checkpoint.stage === 'pr-preparation' && checkpoint.status === STATUSES.APPROVED;
  if (!prStageApproved) {
    throw new Error(
      'The pr-preparation stage must be approved before publish can be approved.'
    );
  }
  const record = { workItemId, approved: true, approvedAt: new Date().toISOString() };
  const file = publishApprovalPath(workItemId);
  ensureDir(file);
  fs.writeFileSync(file, JSON.stringify(record, null, 2) + '\n', 'utf8');
  return record;
}

export function isPublishAllowed(workItemId) {
  return readPublishApproval(workItemId).approved === true;
}
