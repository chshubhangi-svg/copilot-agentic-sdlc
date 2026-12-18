// Deterministic stage-gate rules: validates a stage's artifact and decides
// whether the run may advance, must pause for clarification, or must stay
// put pending approval/revision. No LLM calls happen here — this is the
// mechanical state machine that agents and humans must both go through.

import fs from 'node:fs';
import path from 'node:path';
import { runRoot, stageDir } from './paths.js';
import { readCheckpoint, writeCheckpoint } from './checkpoint.js';
import { STATUSES, nextStage, previousStage, stageByKey } from './stages.js';
import { validators } from './validators/index.js';

export class StageGateError extends Error {}

function readArtifact(workItemId, stage) {
  const file = path.join(runRoot(workItemId), stage.artifact);
  if (!fs.existsSync(file)) {
    return null;
  }
  return fs.readFileSync(file, 'utf8');
}

/**
 * A stage is unlocked when it is the first stage, or when the checkpoint
 * shows its predecessor was approved. Because approveStage() is the only
 * function that ever advances checkpoint.stage to a new value, finding the
 * checkpoint sitting at `stageKey` (in any status) already proves the
 * predecessor was approved.
 */
export function canEnterStage(workItemId, stageKey) {
  const prev = previousStage(stageKey);
  if (!prev) return true;
  const checkpoint = readCheckpoint(workItemId);
  if (!checkpoint) return false;
  if (checkpoint.stage === stageKey) return true;
  return checkpoint.stage === prev.key && checkpoint.status === STATUSES.APPROVED;
}

/**
 * Validate the artifact for `stageKey` and report whether the run may be
 * marked pending_approval. Does not mutate the checkpoint.
 */
export function validateStage(workItemId, stageKey) {
  const stage = stageByKey(stageKey);
  const content = readArtifact(workItemId, stage);
  if (content === null) {
    return { valid: false, errors: [`Missing artifact: ${stage.artifact}`], needsClarification: false };
  }
  const validate = validators[stage.validator];
  if (!validate) {
    throw new StageGateError(`No validator registered for stage "${stageKey}".`);
  }
  return validate(content);
}

/**
 * Run validation and, if it passes, move the stage to pending_approval.
 * If validation fails, marks the stage rejected (needs revision). If the
 * artifact flags open questions, marks needs_clarification instead, which
 * also blocks progression until clarification is resolved and re-validated.
 */
export function submitStageForApproval(workItemId, stageKey) {
  if (!canEnterStage(workItemId, stageKey)) {
    throw new StageGateError(
      `Stage "${stageKey}" is locked: the previous stage has not been approved.`
    );
  }
  const result = validateStage(workItemId, stageKey);
  if (result.needsClarification) {
    const record = writeCheckpoint(workItemId, {
      stage: stageKey,
      status: STATUSES.NEEDS_CLARIFICATION,
      note: 'Open questions must be resolved before this stage can be approved.',
    });
    return { ...result, checkpoint: record };
  }
  if (!result.valid) {
    const record = writeCheckpoint(workItemId, {
      stage: stageKey,
      status: STATUSES.REJECTED,
      note: result.errors.join('; '),
    });
    return { ...result, checkpoint: record };
  }
  const record = writeCheckpoint(workItemId, {
    stage: stageKey,
    status: STATUSES.PENDING_APPROVAL,
    note: 'Validation passed; awaiting explicit approval.',
  });
  return { ...result, checkpoint: record };
}

/** Approve a stage currently pending_approval, advancing the checkpoint to the next stage. */
export function approveStage(workItemId, stageKey) {
  const checkpoint = readCheckpoint(workItemId);
  if (!checkpoint || checkpoint.stage !== stageKey) {
    throw new StageGateError(`Stage "${stageKey}" is not the current stage awaiting a decision.`);
  }
  if (checkpoint.status !== STATUSES.PENDING_APPROVAL) {
    throw new StageGateError(
      `Stage "${stageKey}" is "${checkpoint.status}", not pending_approval; it cannot be approved.`
    );
  }
  writeCheckpoint(workItemId, { stage: stageKey, status: STATUSES.APPROVED, note: 'Approved by reviewer.' });
  const next = nextStage(stageKey);
  if (!next) {
    return readCheckpoint(workItemId);
  }
  return writeCheckpoint(workItemId, {
    stage: next.key,
    status: STATUSES.NOT_STARTED,
    note: `Unlocked after approval of "${stageKey}".`,
  });
}

/** Reject a stage currently pending_approval, sending it back for revision. */
export function rejectStage(workItemId, stageKey, feedback) {
  const checkpoint = readCheckpoint(workItemId);
  if (!checkpoint || checkpoint.stage !== stageKey) {
    throw new StageGateError(`Stage "${stageKey}" is not the current stage awaiting a decision.`);
  }
  if (checkpoint.status !== STATUSES.PENDING_APPROVAL) {
    throw new StageGateError(
      `Stage "${stageKey}" is "${checkpoint.status}", not pending_approval; it cannot be rejected.`
    );
  }
  return writeCheckpoint(workItemId, {
    stage: stageKey,
    status: STATUSES.REJECTED,
    note: feedback || 'Rejected by reviewer; revise and resubmit.',
  });
}

export function stageArtifactDir(workItemId, stageKey) {
  return stageDir(workItemId, stageKey);
}
