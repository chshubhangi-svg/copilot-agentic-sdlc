import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { runRoot } from '../scripts/lib/paths.js';
import { initRun, readCheckpoint } from '../scripts/lib/checkpoint.js';
import {
  submitStageForApproval,
  approveStage,
  rejectStage,
  canEnterStage,
  StageGateError,
} from '../scripts/lib/stageGate.js';
import { freshWorkItemId, cleanupWorkItem } from './testUtils.js';

const FIXTURES = path.resolve('fixtures');

function copyFixtureAsArtifact(workItemId, stageKey, artifactRelPath, fixtureRelPath) {
  const dest = path.join(runRoot(workItemId), artifactRelPath);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(path.join(FIXTURES, fixtureRelPath), dest);
}

test('requirements stage is unlocked for a fresh run; architecture is not', () => {
  const id = freshWorkItemId('gate');
  initRun(id);
  try {
    assert.equal(canEnterStage(id, 'requirements'), true);
    assert.equal(canEnterStage(id, 'architecture'), false);
  } finally {
    cleanupWorkItem(id);
  }
});

test('a valid artifact moves the stage to pending_approval, and approval unlocks the next stage', () => {
  const id = freshWorkItemId('gate');
  initRun(id);
  try {
    copyFixtureAsArtifact(id, 'requirements', 'requirements/requirements.md', 'requirements/valid-requirements.md');
    const result = submitStageForApproval(id, 'requirements');
    assert.equal(result.valid, true);
    assert.equal(readCheckpoint(id).status, 'pending_approval');
    assert.equal(canEnterStage(id, 'architecture'), false);

    approveStage(id, 'requirements');
    assert.equal(readCheckpoint(id).status, 'not_started');
    assert.equal(readCheckpoint(id).stage, 'architecture');
    assert.equal(canEnterStage(id, 'architecture'), true);
  } finally {
    cleanupWorkItem(id);
  }
});

test('an invalid artifact is rejected and does not unlock the next stage', () => {
  const id = freshWorkItemId('gate');
  initRun(id);
  try {
    copyFixtureAsArtifact(
      id,
      'requirements',
      'requirements/requirements.md',
      'requirements/invalid-missing-section.md'
    );
    const result = submitStageForApproval(id, 'requirements');
    assert.equal(result.valid, false);
    assert.equal(readCheckpoint(id).status, 'rejected');
    assert.equal(canEnterStage(id, 'architecture'), false);
    assert.throws(() => approveStage(id, 'requirements'), StageGateError);
  } finally {
    cleanupWorkItem(id);
  }
});

test('a rejection can be revised and resubmitted', () => {
  const id = freshWorkItemId('gate');
  initRun(id);
  try {
    copyFixtureAsArtifact(
      id,
      'requirements',
      'requirements/requirements.md',
      'requirements/invalid-missing-section.md'
    );
    submitStageForApproval(id, 'requirements');
    assert.equal(readCheckpoint(id).status, 'rejected');

    // Revise: overwrite with the valid fixture and resubmit the same stage.
    copyFixtureAsArtifact(id, 'requirements', 'requirements/requirements.md', 'requirements/valid-requirements.md');
    const result = submitStageForApproval(id, 'requirements');
    assert.equal(result.valid, true);
    assert.equal(readCheckpoint(id).status, 'pending_approval');
  } finally {
    cleanupWorkItem(id);
  }
});

test('open questions set needs_clarification and block progression', () => {
  const id = freshWorkItemId('gate');
  initRun(id);
  try {
    copyFixtureAsArtifact(
      id,
      'requirements',
      'requirements/requirements.md',
      'requirements/needs-clarification.md'
    );
    const result = submitStageForApproval(id, 'requirements');
    assert.equal(result.needsClarification, true);
    assert.equal(readCheckpoint(id).status, 'needs_clarification');
    assert.equal(canEnterStage(id, 'architecture'), false);
  } finally {
    cleanupWorkItem(id);
  }
});

test('explicit rejectStage() only works on a pending_approval stage, and keeps the next stage locked', () => {
  const id = freshWorkItemId('gate');
  initRun(id);
  try {
    copyFixtureAsArtifact(id, 'requirements', 'requirements/requirements.md', 'requirements/valid-requirements.md');
    submitStageForApproval(id, 'requirements'); // now pending_approval
    rejectStage(id, 'requirements', 'Please add a security review note.');
    assert.equal(readCheckpoint(id).status, 'rejected');
    assert.equal(canEnterStage(id, 'architecture'), false);
  } finally {
    cleanupWorkItem(id);
  }
});

test('submitStageForApproval throws if the stage is still locked', () => {
  const id = freshWorkItemId('gate');
  initRun(id);
  try {
    copyFixtureAsArtifact(id, 'architecture', 'architecture/architecture.md', 'architecture/valid-architecture.md');
    assert.throws(() => submitStageForApproval(id, 'architecture'), StageGateError);
  } finally {
    cleanupWorkItem(id);
  }
});

test('a missing artifact fails validation with a clear error', () => {
  const id = freshWorkItemId('gate');
  initRun(id);
  try {
    const result = submitStageForApproval(id, 'requirements');
    assert.equal(result.valid, false);
    assert.match(result.errors[0], /Missing artifact/);
  } finally {
    cleanupWorkItem(id);
  }
});
