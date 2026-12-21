import test from 'node:test';
import assert from 'node:assert/strict';
import { validateAnswer } from '../../app/src/validate.js';

const MSG = 'Please provide an answer before moving forward';

test('empty and whitespace-only are rejected with the message', () => {
  assert.deepEqual(validateAnswer(''), { valid: false, error: MSG });
  assert.deepEqual(validateAnswer('   '), { valid: false, error: MSG });
});

test('exactly 50 characters accepted, 51 rejected', () => {
  assert.equal(validateAnswer('1'.repeat(50)).valid, true);
  assert.equal(validateAnswer('1'.repeat(51)).valid, false);
});

test('non-numeric text passes validation', () => {
  assert.equal(validateAnswer('abc').valid, true);
});
