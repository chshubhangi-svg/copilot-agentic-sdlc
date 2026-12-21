/**
 * Render the Results view: "score / total" as plain text. No per-question
 * review and no link back. If no quiz has been completed (result is null),
 * nothing about a score is shown; the caller renders the start state instead.
 * Reload (a full page load) always creates a fresh quiz, so no score is
 * restored and a finished quiz cannot be re-entered.
 */
export function renderResultsView(doc, mount, result) {
  if (!result) return false;
  const heading = doc.createElement('h2');
  heading.textContent = 'Quiz complete';
  const score = doc.createElement('p');
  score.setAttribute('data-testid', 'results-score');
  score.textContent = `${result.score} / ${result.total}`;
  mount.replaceChildren(heading, score);
  return true;
}
