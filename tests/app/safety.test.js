import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const appDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'app');

function listFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? listFiles(path.join(dir, e.name)) : [path.join(dir, e.name)]);
}

const FORBIDDEN = [
  /\beval\s*\(/, /new\s+Function/, /innerHTML/, /dangerouslySetInnerHTML/,
  /localStorage/, /sessionStorage/, /indexedDB/, /document\.cookie/,
  /\bfetch\b/, /XMLHttpRequest/, /history\.pushState/, /history\.replaceState/,
];

test('app/ source contains no forbidden APIs', () => {
  const files = listFiles(appDir);
  assert.ok(files.length > 0);
  for (const file of files) {
    const src = fs.readFileSync(file, 'utf8');
    for (const re of FORBIDDEN) {
      assert.equal(re.test(src), false, `${path.relative(appDir, file)} matches ${re}`);
    }
  }
});

test('no async or network step in the advance path (NFR-2, structural)', () => {
  for (const f of ['quizView.js', 'quiz.js', 'check.js', 'validate.js']) {
    const src = fs.readFileSync(path.join(appDir, 'src', f), 'utf8');
    assert.equal(/\basync\b|\bawait\b|setTimeout|Promise/.test(src), false, f);
  }
});
