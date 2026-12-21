import { MAX_ANSWER_LENGTH } from './config.js';

/**
 * Render the current question into `mount`. All text uses textContent only.
 * One form `submit` handler serves both Enter and the button click.
 * Re-rendering is fully synchronous and local.
 */
export function renderQuizView(doc, mount, quiz, onFinish) {
  const question = quiz.current();

  if (!question) {
    const empty = doc.createElement('p');
    empty.setAttribute('data-testid', 'no-questions');
    empty.textContent = 'No questions available';
    mount.replaceChildren(empty);
    return;
  }

  const form = doc.createElement('form');
  form.setAttribute('novalidate', '');

  const text = doc.createElement('p');
  text.setAttribute('data-testid', 'question-text');
  text.textContent = question.text;

  const input = doc.createElement('input');
  input.setAttribute('type', 'text');
  input.setAttribute('data-testid', 'answer-input');
  input.setAttribute('aria-label', 'Your answer');
  input.setAttribute('autocomplete', 'off');
  input.setAttribute('maxlength', String(MAX_ANSWER_LENGTH));
  input.maxLength = MAX_ANSWER_LENGTH;
  input.value = '';

  const message = doc.createElement('p');
  message.setAttribute('data-testid', 'validation-message');
  message.setAttribute('role', 'alert');
  message.setAttribute('aria-live', 'assertive');
  message.textContent = '';

  const button = doc.createElement('button');
  button.setAttribute('type', 'submit');
  button.setAttribute('data-testid', 'next-button');
  button.textContent = quiz.isLast() ? 'Finish Quiz' : 'Next';

  // aria-disabled (not native disabled) so a click still shows the message.
  const syncButtonState = () => {
    button.setAttribute('aria-disabled', input.value.trim() === '' ? 'true' : 'false');
  };
  syncButtonState();

  input.addEventListener('input', () => {
    if (input.value.length > MAX_ANSWER_LENGTH) {
      input.value = input.value.slice(0, MAX_ANSWER_LENGTH);
    }
    syncButtonState();
  });

  form.addEventListener('submit', (event) => {
    if (event && event.preventDefault) event.preventDefault();
    const outcome = quiz.submit(input.value);
    if (!outcome.ok) {
      message.textContent = outcome.error || '';
      return;
    }
    message.textContent = '';
    input.value = '';
    if (outcome.finished) {
      onFinish();
    } else {
      renderQuizView(doc, mount, quiz, onFinish);
    }
  });

  form.appendChild(text);
  form.appendChild(input);
  form.appendChild(message);
  form.appendChild(button);
  mount.replaceChildren(form);
  input.focus();
}
