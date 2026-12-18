import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { validators } from '../scripts/lib/validators/index.js';

const FIXTURES = path.resolve('fixtures');

const CASES = [
  ['architecture', 'architecture/valid-architecture.md'],
  ['designReview', 'design-review/valid-design-review.md'],
  ['plan', 'planning/valid-plan.md'],
  ['codeGeneration', 'code-generation/valid-code-generation-report.md'],
  ['codeReview', 'code-review/valid-code-review.md'],
  ['testReport', 'test-execution/valid-test-report.md'],
  ['pr', 'pr-preparation/valid-pr.md'],
];

for (const [validatorName, fixturePath] of CASES) {
  test(`${validatorName} validator accepts its valid fixture`, () => {
    const content = fs.readFileSync(path.join(FIXTURES, fixturePath), 'utf8');
    const result = validators[validatorName](content);
    assert.equal(result.valid, true, JSON.stringify(result.errors));
  });

  test(`${validatorName} validator rejects an empty document`, () => {
    const result = validators[validatorName]('# nothing here');
    assert.equal(result.valid, false);
    assert.ok(result.errors.length > 0);
  });
}

test('architecture validator requires a mermaid diagram block', () => {
  const content = fs.readFileSync(path.join(FIXTURES, 'architecture/valid-architecture.md'), 'utf8');
  const stripped = content.replace(/```mermaid[\s\S]*?```/, 'N/A');
  const result = validators.architecture(stripped);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((e) => /mermaid/.test(e)));
});

test('design-review validator requires an allowed verdict', () => {
  const content = fs.readFileSync(path.join(FIXTURES, 'design-review/valid-design-review.md'), 'utf8');
  const bad = content.replace('Approved', 'Looks fine I guess');
  const result = validators.designReview(bad);
  assert.equal(result.valid, false);
});

test('plan validator requires sequential T-n task ids', () => {
  const content = fs.readFileSync(path.join(FIXTURES, 'planning/valid-plan.md'), 'utf8');
  const bad = content.replace('### T2:', '### T5:');
  const result = validators.plan(bad);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((e) => /sequential/.test(e)));
});
