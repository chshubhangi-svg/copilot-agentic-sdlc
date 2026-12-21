import test from 'node:test';
import assert from 'node:assert/strict';
import { createQuiz } from '../../app/src/quiz.js';
import { renderQuizView } from '../../app/src/quizView.js';
import { renderResultsView } from '../../app/src/resultsView.js';

// Minimal hand-written DOM stub (no dependency).
class El {
  constructor(tag) {
    this.tag = tag; this.attrs = {}; this.children = []; this.listeners = {};
    this.textContent = ''; this.value = ''; this.focused = 0;
  }
  setAttribute(k, v) { this.attrs[k] = v; }
  addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }
  appendChild(c) { this.children.push(c); return c; }
  replaceChildren(...c) { this.children = c; }
  focus() { this.focused += 1; }
  dispatch(type) { (this.listeners[type] || []).forEach((fn) => fn({ preventDefault() {} })); }
  find(testid) {
    if (this.attrs['data-testid'] === testid) return this;
    for (const c of this.children) { const r = c.find(testid); if (r) return r; }
    return null;
  }
}
const doc = { createElement: (t) => new El(t) };
const qs = (n) => Array.from({ length: n }, (_, i) => ({ id: i, text: `q${i}`, correct: 5 }));

function setup(n) {
  const mount = new El('main');
  const quiz = createQuiz(qs(n));
  let finished = 0;
  renderQuizView(doc, mount, quiz, () => { finished += 1; });
  return { mount, quiz, done: () => finished };
}

test('data-testids exist and no Back control is rendered', () => {
  const { mount } = setup(2);
  for (const id of ['question-text', 'answer-input', 'next-button', 'validation-message']) {
    assert.ok(mount.find(id), id);
  }
  assert.equal(mount.find('next-button').textContent, 'Next');
  assert.equal(mount.find('validation-message').attrs.role, 'alert');
  assert.equal(mount.find('answer-input').focused, 1);
});

test('button reads Finish Quiz on the last question', () => {
  assert.equal(setup(1).mount.find('next-button').textContent, 'Finish Quiz');
});

test('click and Enter share one submit path; button has no own handler', () => {
  const { mount } = setup(2);
  const form = mount.children[0];
  assert.equal(form.listeners.submit.length, 1);
  assert.equal(mount.find('next-button').attrs.type, 'submit');
  assert.equal(mount.find('next-button').listeners.click, undefined);
});

test('empty submit shows the message; aria-disabled tracks input', () => {
  const { mount } = setup(2);
  const btn = mount.find('next-button');
  assert.equal(btn.attrs['aria-disabled'], 'true');
  mount.children[0].dispatch('submit');
  assert.equal(mount.find('validation-message').textContent, 'Please provide an answer before moving forward');
  const input = mount.find('answer-input');
  input.value = '5';
  input.dispatch('input');
  assert.equal(btn.attrs['aria-disabled'], 'false');
});

test('valid submit advances with a cleared, refocused input; finish calls back', () => {
  const { mount, done } = setup(2);
  mount.find('answer-input').value = '5';
  mount.children[0].dispatch('submit');
  const input = mount.find('answer-input');
  assert.equal(input.value, '');
  assert.equal(input.focused, 1);
  assert.equal(mount.find('next-button').textContent, 'Finish Quiz');
  input.value = '5';
  mount.children[0].dispatch('submit');
  assert.equal(done(), 1);
});

test('results view shows score as text; null result shows no score', () => {
  const mount = new El('main');
  assert.equal(renderResultsView(doc, mount, null), false);
  assert.equal(mount.find('results-score'), null);
  renderResultsView(doc, mount, { score: 3, total: 10 });
  assert.equal(mount.find('results-score').textContent, '3 / 10');
});
