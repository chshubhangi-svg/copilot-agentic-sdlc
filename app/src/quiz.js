import { validateAnswer } from './validate.js';
import { checkAnswer } from './check.js';

/**
 * In-memory quiz state. Only the running correct count is kept; raw answers
 * are discarded right after checking. There is deliberately no way back.
 */
export function createQuiz(questions) {
  const total = questions.length;
  let currentIndex = 0;
  let correctCount = 0;
  let finished = total === 0;

  return {
    total,
    current: () => (finished ? null : questions[currentIndex]),
    isLast: () => currentIndex === total - 1,
    isFinished: () => finished,
    /** @returns {{ok:boolean,error:string|null,finished:boolean}} */
    submit(value) {
      if (finished) return { ok: false, error: null, finished: true };
      const v = validateAnswer(value);
      if (!v.valid) return { ok: false, error: v.error, finished };
      if (checkAnswer(value, questions[currentIndex].correct)) correctCount += 1;
      if (currentIndex === total - 1) finished = true;
      else currentIndex += 1;
      return { ok: true, error: null, finished };
    },
    result: () => (finished ? { score: correctCount, total } : null),
  };
}
