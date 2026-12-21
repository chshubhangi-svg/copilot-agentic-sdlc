import test from 'node:test';
import assert from 'node:assert/strict';
import { createQuiz } from '../../app/src/quiz.js';

const qs = (n) => Array.from({ length: n }, (_, i) => ({ id: i, text: `q${i}`, correct: i + 2 }));

test('score counts only correct answers; result null until finished', () => {
  const quiz = createQuiz(qs(3));
  assert.equal(quiz.result(), null);
  assert.equal(quiz.submit('2').ok, true);
  assert.equal(quiz.submit('wrong').ok, true);
  assert.equal(quiz.result(), null);
  const last = quiz.submit('4');
  assert.equal(last.finished, true);
  assert.deepEqual(quiz.result(), { score: 2, total: 3 });
});

test('invalid submit does not advance or score', () => {
  const quiz = createQuiz(qs(2));
  const out = quiz.submit('  ');
  assert.equal(out.ok, false);
  assert.equal(quiz.current().id, 0);
});

test('isLast is correct for total 1 and total 10', () => {
  const one = createQuiz(qs(1));
  assert.equal(one.isLast(), true);
  const ten = createQuiz(qs(10));
  for (let i = 0; i < 9; i += 1) {
    assert.equal(ten.isLast(), false);
    ten.submit('1');
  }
  assert.equal(ten.isLast(), true);
});

test('no way back and finished quiz cannot be re-entered', () => {
  const quiz = createQuiz(qs(1));
  assert.deepEqual(Object.keys(quiz).filter((k) => /prev|back/i.test(k)), []);
  quiz.submit('2');
  assert.equal(quiz.current(), null);
  assert.equal(quiz.submit('2').ok, false);
  assert.deepEqual(quiz.result(), { score: 1, total: 1 });
});
