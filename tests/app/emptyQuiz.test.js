import test from 'node:test';
import assert from 'node:assert/strict';
import { createQuiz } from '../../app/src/quiz.js';
import { renderQuizView } from '../../app/src/quizView.js';

class El {
  constructor(tag) { this.tag = tag; this.attrs = {}; this.children = []; this.textContent = ''; }
  setAttribute(k, v) { this.attrs[k] = v; }
  replaceChildren(...c) { this.children = c; }
}
const doc = { createElement: (t) => new El(t) };

test('empty question list shows a plain message, no crash, no score', () => {
  const mount = new El('main');
  let finished = 0;
  assert.doesNotThrow(() => renderQuizView(doc, mount, createQuiz([]), () => { finished += 1; }));
  assert.equal(mount.children.length, 1);
  assert.equal(mount.children[0].textContent, 'No questions available');
  assert.equal(finished, 0);
  assert.doesNotMatch(mount.children[0].textContent, /\d+\s*\/\s*\d+/);
});
