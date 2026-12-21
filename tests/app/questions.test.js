import test from 'node:test';
import assert from 'node:assert/strict';
import { generateQuestions } from '../../app/src/questions.js';

function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

test('questions are multiplication or division with whole-number answers', () => {
  for (let seed = 1; seed <= 200; seed += 1) {
    for (const q of generateQuestions(10, seeded(seed))) {
      const m = /^(\d+) ([\u00d7\u00f7]) (\d+)$/.exec(q.text);
      assert.ok(m, q.text);
      const [, a, op, b] = m;
      const expected = op === '\u00d7' ? Number(a) * Number(b) : Number(a) / Number(b);
      assert.ok(Number.isInteger(expected));
      assert.equal(q.correct, expected);
    }
  }
});

test('generateQuestions(1) works and default rng works', () => {
  assert.equal(generateQuestions(1, seeded(7)).length, 1);
  assert.equal(generateQuestions().length, 10);
});
