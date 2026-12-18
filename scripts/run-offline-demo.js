#!/usr/bin/env node
// Offline, fixture-driven demo of the stage-gate state machine. This does
// NOT invoke any Copilot agent or LLM — it proves the deterministic
// mechanics (validation, clarification, approval, rejection, resume,
// publish-gating) that the agents and a human reviewer both rely on.
//
// Usage: node scripts/run-offline-demo.js

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { initRun, readCheckpoint } from './lib/checkpoint.js';
import { submitStageForApproval, approveStage, rejectStage, canEnterStage } from './lib/stageGate.js';
import { approvePublish, isPublishAllowed } from './lib/publishApproval.js';
import { makeLocalRunId } from './lib/workItem.js';
import { runRoot } from './lib/paths.js';
import { STAGES } from './lib/stages.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');
const FIXTURES = path.join(REPO_ROOT, 'fixtures');

let failures = 0;
function assert(condition, message) {
  if (condition) {
    console.log(`  PASS  ${message}`);
  } else {
    console.log(`  FAIL  ${message}`);
    failures++;
  }
}

function section(title) {
  console.log(`\n=== ${title} ===`);
}

function writeArtifact(workItemId, stageKey, fixtureRelPath) {
  const stage = STAGES.find((s) => s.key === stageKey);
  const dest = path.join(runRoot(workItemId), stage.artifact);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(path.join(FIXTURES, fixtureRelPath), dest);
}

// --- Scenario A: full happy path, every stage approved in order --------
section('Scenario A: full happy-path run (PROJ-123)');
const idA = 'PROJ-123';
initRun(idA);
const stageToFixture = {
  requirements: 'requirements/valid-requirements.md',
  architecture: 'architecture/valid-architecture.md',
  'design-review': 'design-review/valid-design-review.md',
  planning: 'planning/valid-plan.md',
  'code-generation': 'code-generation/valid-code-generation-report.md',
  'code-review': 'code-review/valid-code-review.md',
  'test-execution': 'test-execution/valid-test-report.md',
  'pr-preparation': 'pr-preparation/valid-pr.md',
};
for (const stage of STAGES) {
  assert(canEnterStage(idA, stage.key), `${stage.key} is unlocked when reached in order`);
  writeArtifact(idA, stage.key, stageToFixture[stage.key]);
  const result = submitStageForApproval(idA, stage.key);
  assert(result.valid && !result.needsClarification, `${stage.key} artifact passes validation`);
  assert(result.checkpoint.status === 'pending_approval', `${stage.key} is pending_approval after validation`);
  approveStage(idA, stage.key);
}
assert(readCheckpoint(idA).status === 'approved', 'final stage (pr-preparation) is approved');
assert(!isPublishAllowed(idA), 'publish is NOT allowed before separate explicit approval');
approvePublish(idA);
assert(isPublishAllowed(idA), 'publish IS allowed after explicit approve-publish');

// --- Scenario B: standalone requirements-only run, no credentials ------
section('Scenario B: standalone requirements run with no Jira/Confluence credentials');
const idB = makeLocalRunId('standalone-brief');
initRun(idB);
writeArtifact(idB, 'requirements', 'requirements/valid-requirements.md');
// Overwrite Sources section to show a credential-less run is reported accurately.
{
  const file = path.join(runRoot(idB), 'requirements/requirements.md');
  const content = fs
    .readFileSync(file, 'utf8')
    .replace(
      /## Sources[\s\S]*?(?=\n## )/,
      '## Sources\n\n- Jira: not-configured\n- Confluence: not-configured\n\n'
    );
  fs.writeFileSync(file, content, 'utf8');
}
const resultB = submitStageForApproval(idB, 'requirements');
assert(resultB.valid, 'standalone run with no credentials still validates structurally');
assert(!canEnterStage(idB, 'architecture'), 'architecture stays locked until requirements is approved');

// --- Scenario C: missing information triggers clarification -----------
section('Scenario C: missing information triggers clarification and blocks progression');
const idC = makeLocalRunId('needs-clarification');
initRun(idC);
writeArtifact(idC, 'requirements', 'requirements/needs-clarification.md');
const resultC = submitStageForApproval(idC, 'requirements');
assert(resultC.needsClarification === true, 'open questions are detected');
assert(readCheckpoint(idC).status === 'needs_clarification', 'checkpoint status is needs_clarification');
assert(!canEnterStage(idC, 'architecture'), 'architecture is blocked while requirements needs clarification');

// --- Scenario D: failed validation blocks progression ------------------
section('Scenario D: failed validation blocks progression (rejected, not silently passed)');
const idD = makeLocalRunId('invalid-requirements');
initRun(idD);
writeArtifact(idD, 'requirements', 'requirements/invalid-missing-section.md');
const resultD = submitStageForApproval(idD, 'requirements');
assert(resultD.valid === false, 'structurally incomplete requirements doc fails validation');
assert(readCheckpoint(idD).status === 'rejected', 'checkpoint status is rejected');
assert(!canEnterStage(idD, 'architecture'), 'architecture is blocked after a rejected requirements stage');

// A rejection sends the same stage for revision, never auto-unlocking next.
let threw = false;
try {
  approveStage(idD, 'requirements');
} catch {
  threw = true;
}
assert(threw, 'a rejected stage cannot be approved directly; it must be revised and resubmitted');

// --- Scenario E: fresh-session resume from saved checkpoint ------------
section('Scenario E: a fresh session can resume from a saved checkpoint');
// Re-read everything from disk only, simulating a brand-new process/chat
// that has no in-memory state from Scenario A.
const resumedCheckpoint = readCheckpoint(idA);
assert(resumedCheckpoint.workItemId === idA, 'resumed checkpoint belongs to the expected run');
assert(resumedCheckpoint.status === 'approved', 'resumed checkpoint reflects the last known approved state');

console.log(`\n${failures === 0 ? 'ALL SCENARIOS PASSED' : `${failures} ASSERTION(S) FAILED`}`);
process.exit(failures === 0 ? 0 : 1);
