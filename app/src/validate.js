import { MAX_ANSWER_LENGTH, EMPTY_ANSWER_MESSAGE } from './config.js';

/** @returns {{valid:boolean,error:string|null}} */
export function validateAnswer(value) {
  const trimmed = String(value ?? '').trim();
  if (trimmed.length === 0 || trimmed.length > MAX_ANSWER_LENGTH) {
    return { valid: false, error: EMPTY_ANSWER_MESSAGE };
  }
  return { valid: true, error: null };
}
