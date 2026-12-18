import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseWorkItemId, makeLocalRunId, WorkItemValidationError, isJiraKey } from '../scripts/lib/workItem.js';

test('accepts a valid Jira issue key', () => {
  const result = parseWorkItemId('PROJ-123');
  assert.equal(result.type, 'jira');
  assert.equal(result.id, 'PROJ-123');
  assert.equal(isJiraKey('PROJ-123'), true);
});

test('rejects an empty work item id', () => {
  assert.throws(() => parseWorkItemId('  '), WorkItemValidationError);
});

test('rejects an arbitrary unsafe string (not a key, not an assigned local id)', () => {
  assert.throws(() => parseWorkItemId('../../etc/passwd'), WorkItemValidationError);
  assert.throws(() => parseWorkItemId('my cool feature'), WorkItemValidationError);
});

test('makeLocalRunId produces a parseable local id', () => {
  const now = new Date(Date.UTC(2026, 11, 11, 10, 30, 0));
  const id = makeLocalRunId('Dark Mode Toggle!!', now);
  assert.equal(id, 'local-dark-mode-toggle-20261211103000');
  const result = parseWorkItemId(id);
  assert.equal(result.type, 'local');
});

test('makeLocalRunId falls back to a default slug for empty titles', () => {
  const now = new Date(Date.UTC(2026, 0, 1, 0, 0, 0));
  const id = makeLocalRunId('', now);
  assert.match(id, /^local-brief-\d{14}$/);
});
