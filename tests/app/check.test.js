import test from 'node:test';
import assert from 'node:assert/strict';
import { checkAnswer } from '../../app/src/check.js';

test('numeric forms equal to 12 are correct', () => {
  for (const v of ['12', '+12', '012', '12.0', ' 12 ']) {
    assert.equal(checkAnswer(v, 12), true, v);
  }
});

test('other inputs are incorrect against 12', () => {
  for (const v of ['13', '12.5', '1,2', '1e1', '0x10', 'abc', '']) {
    assert.equal(checkAnswer(v, 12), false, v);
  }
});
