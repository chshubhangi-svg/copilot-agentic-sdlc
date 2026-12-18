import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { validate } from '../scripts/lib/validators/requirements.js';

const FIXTURES = path.resolve('fixtures', 'requirements');

function read(name) {
  return fs.readFileSync(path.join(FIXTURES, name), 'utf8');
}

test('valid requirements fixture passes with no errors and no clarification needed', () => {
  const result = validate(read('valid-requirements.md'));
  assert.equal(result.valid, true);
  assert.deepEqual(result.errors, []);
  assert.equal(result.needsClarification, false);
});

test('fixture missing a required section fails with a specific error', () => {
  const result = validate(read('invalid-missing-section.md'));
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((e) => e.includes('Existing Functionality & Reuse Opportunities')));
});

test('unresolved open questions flag needsClarification without necessarily failing structure', () => {
  const result = validate(read('needs-clarification.md'));
  assert.equal(result.needsClarification, true);
});

test('FR ids must be sequential starting at 1 with no gaps', () => {
  const content = read('valid-requirements.md').replace('### FR-2:', '### FR-3:');
  const result = validate(content);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((e) => /sequential/.test(e)));
});

test('FR acceptance criteria must include Given/When/Then', () => {
  const content = read('valid-requirements.md').replace(
    /- Acceptance Criteria:[\s\S]*?(?=\n## )/,
    '- Acceptance Criteria:\n  - The toggle exists.\n\n'
  );
  const result = validate(content);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((e) => /Given\/When\/Then/.test(e)));
});

test('Sources entries must use the controlled vocabulary', () => {
  const content = read('valid-requirements.md').replace(
    /## Sources[\s\S]*?(?=\n## )/,
    '## Sources\n\n- Jira: looked at it\n\n'
  );
  const result = validate(content);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((e) => /must report one of/.test(e)));
});
