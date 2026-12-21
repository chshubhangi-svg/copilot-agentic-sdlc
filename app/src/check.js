// Accepted numeric grammar (after trim): optional sign, digits, optional
// trailing-zero decimal part. Anything else is simply incorrect.
const NUMERIC = /^([+-]?)(\d+)(\.0+)?$/;

export function checkAnswer(value, correct) {
  const match = NUMERIC.exec(String(value ?? '').trim());
  if (!match) return false;
  const digits = match[2].replace(/^0+(?=\d)/, '');
  const normalized = (match[1] === '-' && digits !== '0' ? '-' : '') + digits;
  return normalized === String(correct);
}
