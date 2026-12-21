import {
  TOTAL_QUESTIONS,
  MULTIPLICATION_RANGE,
  DIVISION_DIVISOR_RANGE,
  DIVISION_QUOTIENT_RANGE,
} from './config.js';

function randInt(range, rng) {
  return range.min + Math.floor(rng() * (range.max - range.min + 1));
}

/**
 * Generate multiplication/division questions. Division is built as
 * divisor x quotient, so the answer is always a whole number.
 * @returns {{id:number,text:string,correct:number}[]}
 */
export function generateQuestions(count = TOTAL_QUESTIONS, rng = Math.random) {
  const questions = [];
  for (let id = 0; id < count; id += 1) {
    if (rng() < 0.5) {
      const a = randInt(MULTIPLICATION_RANGE, rng);
      const b = randInt(MULTIPLICATION_RANGE, rng);
      questions.push({ id, text: `${a} \u00d7 ${b}`, correct: a * b });
    } else {
      const divisor = randInt(DIVISION_DIVISOR_RANGE, rng);
      const quotient = randInt(DIVISION_QUOTIENT_RANGE, rng);
      questions.push({ id, text: `${divisor * quotient} \u00f7 ${divisor}`, correct: quotient });
    }
  }
  return questions;
}
