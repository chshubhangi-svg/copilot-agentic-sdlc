import { generateQuestions } from './questions.js';
import { createQuiz } from './quiz.js';
import { renderQuizView } from './quizView.js';
import { renderResultsView } from './resultsView.js';

// Back/reload behaviour (SCRUM-1 FR-6, FR-7, FR-11): this app never adds
// browser history entries and never writes to storage or the URL. The
// browser Back button therefore leaves the app rather than returning to an
// earlier question or re-entering a finished quiz. Reload starts a fresh
// quiz; no score or answers are restored.
export function start(doc = document) {
  const mount = doc.getElementById('app');
  const quiz = createQuiz(generateQuestions());

  const showResults = () => {
    // With no completed quiz, show the start state, never a score.
    if (!renderResultsView(doc, mount, quiz.result())) showQuiz();
  };
  const showQuiz = () => renderQuizView(doc, mount, quiz, showResults);
  showQuiz();
}

if (typeof document !== 'undefined') start(document);
