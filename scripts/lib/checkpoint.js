// Versioned, append-only checkpoint state for a single run. checkpoint.json
// holds the latest pointer (current stage + status); history.jsonl is an
// append-only audit log of every transition so a fresh chat/session can
// reconstruct exactly how a run reached its current state.

import fs from 'node:fs';
import path from 'node:path';
import { checkpointPath, historyPath, runRoot } from './paths.js';
import { STATUSES } from './stages.js';

function ensureDir(filePath) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
}

export function readCheckpoint(workItemId) {
  const file = checkpointPath(workItemId);
  if (!fs.existsSync(file)) {
    return null;
  }
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

export function writeCheckpoint(workItemId, { stage, status, note = null }) {
  const file = checkpointPath(workItemId);
  ensureDir(file);
  const previous = readCheckpoint(workItemId);
  const version = (previous?.version ?? 0) + 1;
  const record = {
    workItemId,
    stage,
    status,
    version,
    note,
    updatedAt: new Date().toISOString(),
  };
  fs.writeFileSync(file, JSON.stringify(record, null, 2) + '\n', 'utf8');
  appendHistory(workItemId, record);
  return record;
}

export function appendHistory(workItemId, record) {
  const file = historyPath(workItemId);
  ensureDir(file);
  fs.appendFileSync(file, JSON.stringify(record) + '\n', 'utf8');
}

export function readHistory(workItemId) {
  const file = historyPath(workItemId);
  if (!fs.existsSync(file)) {
    return [];
  }
  return fs
    .readFileSync(file, 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line));
}

export function initRun(workItemId) {
  fs.mkdirSync(runRoot(workItemId), { recursive: true });
  const existing = readCheckpoint(workItemId);
  if (existing) {
    return existing;
  }
  return writeCheckpoint(workItemId, {
    stage: 'requirements',
    status: STATUSES.NOT_STARTED,
    note: 'Run initialized.',
  });
}
