import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs';
import { runRoot } from '../scripts/lib/paths.js';
import { initRun, readCheckpoint, readHistory } from '../scripts/lib/checkpoint.js';
import { submitStageForApproval, approveStage } from '../scripts/lib/stageGate.js';
import { freshWorkItemId, cleanupWorkItem } from './testUtils.js';

const FIXTURES = path.resolve('fixtures');

function copyFixtureAsArtifact(workItemId, artifactRelPath, fixtureRelPath) {
  const dest = path.join(runRoot(workItemId), artifactRelPath);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(path.join(FIXTURES, fixtureRelPath), dest);
}

test('a fresh read of checkpoint.json reconstructs the exact state a new session would see', () => {
  const id = freshWorkItemId('resume');
  initRun(id);
  try {
    copyFixtureAsArtifact(id, 'requirements/requirements.md', 'requirements/valid-requirements.md');
    submitStageForApproval(id, 'requirements');
    approveStage(id, 'requirements');

    // Simulate "closing the chat": nothing but a fresh readCheckpoint() call,
    // no in-memory state carried over.
    const resumed = readCheckpoint(id);
    assert.equal(resumed.stage, 'architecture');
    assert.equal(resumed.status, 'not_started');

    const history = readHistory(id);
    assert.ok(history.length >= 3, 'history retains every transition (init, pending_approval, approved, unlock)');
    assert.equal(history[0].status, 'not_started');
  } finally {
    cleanupWorkItem(id);
  }
});

test('history.jsonl versions increase monotonically and are never rewritten', () => {
  const id = freshWorkItemId('resume');
  initRun(id);
  try {
    copyFixtureAsArtifact(id, 'requirements/requirements.md', 'requirements/valid-requirements.md');
    submitStageForApproval(id, 'requirements');
    approveStage(id, 'requirements');
    const history = readHistory(id);
    const versions = history.map((h) => h.version);
    const sorted = [...versions].sort((a, b) => a - b);
    assert.deepEqual(versions, sorted);
    assert.equal(new Set(versions).size, versions.length);
  } finally {
    cleanupWorkItem(id);
  }
});
