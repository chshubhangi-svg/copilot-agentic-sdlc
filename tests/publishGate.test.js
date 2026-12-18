import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs';
import { runRoot } from '../scripts/lib/paths.js';
import { initRun } from '../scripts/lib/checkpoint.js';
import { submitStageForApproval, approveStage } from '../scripts/lib/stageGate.js';
import { approvePublish, isPublishAllowed, readPublishApproval } from '../scripts/lib/publishApproval.js';
import { STAGES } from '../scripts/lib/stages.js';
import { validate as validatePr } from '../scripts/lib/validators/pr.js';
import { freshWorkItemId, cleanupWorkItem } from './testUtils.js';

const FIXTURES = path.resolve('fixtures');

const STAGE_FIXTURE = {
  requirements: 'requirements/valid-requirements.md',
  architecture: 'architecture/valid-architecture.md',
  'design-review': 'design-review/valid-design-review.md',
  planning: 'planning/valid-plan.md',
  'code-generation': 'code-generation/valid-code-generation-report.md',
  'code-review': 'code-review/valid-code-review.md',
  'test-execution': 'test-execution/valid-test-report.md',
  'pr-preparation': 'pr-preparation/valid-pr.md',
};

function driveToApprovedPr(id) {
  initRun(id);
  for (const stage of STAGES) {
    const dest = path.join(runRoot(id), stage.artifact);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(path.join(FIXTURES, STAGE_FIXTURE[stage.key]), dest);
    submitStageForApproval(id, stage.key);
    approveStage(id, stage.key);
  }
}

test('publish is not allowed until pr-preparation stage is approved, even with a valid pr.md', () => {
  const id = freshWorkItemId('pr');
  try {
    initRun(id);
    assert.throws(() => approvePublish(id));
    assert.equal(isPublishAllowed(id), false);
  } finally {
    cleanupWorkItem(id);
  }
});

test('publish is allowed only after the pr-preparation stage is approved and a second explicit approval is recorded', () => {
  const id = freshWorkItemId('pr');
  try {
    driveToApprovedPr(id);
    assert.equal(isPublishAllowed(id), false, 'stage approval alone does not permit publish');
    const record = approvePublish(id);
    assert.equal(record.approved, true);
    assert.equal(isPublishAllowed(id), true);
    assert.equal(readPublishApproval(id).approved, true);
  } finally {
    cleanupWorkItem(id);
  }
});

test('pr.md validator requires a Publish Status and rejects an unsubstantiated "Published" claim', () => {
  const valid = fs.readFileSync(path.join(FIXTURES, 'pr-preparation/valid-pr.md'), 'utf8');
  assert.equal(validatePr(valid).valid, true);

  const fabricated = valid.replace(/## Publish Status[\s\S]*$/, '## Publish Status\n\nPublished.\n');
  const result = validatePr(fabricated);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((e) => /PR URL as evidence/.test(e)));
});
