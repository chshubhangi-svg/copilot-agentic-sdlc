---
description: "Use when writing or modifying scripts/ or tests/ in this repo: Node.js ESM conventions, zero-dependency policy, and the validator/stage-gate pattern."
applyTo: "scripts/**,tests/**"
---

# Scripts & Tests Conventions

- Plain Node.js ESM (`"type": "module"` in `package.json`), Node >= 18
  built-ins only. Do not add npm dependencies — this project intentionally
  has zero runtime/dev dependencies so the offline demo has no install step.
- Tests use the built-in `node:test` + `node:assert/strict`, run via
  `npm test` (`node --test "tests/**/*.test.js"`).
- Every stage validator in `scripts/lib/validators/*.js` exports a single
  `validate(content) -> { valid, errors, needsClarification }` function.
  Keep validators structural (required sections, id sequencing, required
  fields, controlled vocabulary) — never enforce a fixed word/requirement
  count.
- Stage-gate state transitions must go through `scripts/lib/stageGate.js`
  and `scripts/lib/checkpoint.js`. Do not write `.state/checkpoint.json` or
  `.state/history.jsonl` directly from anywhere else.
- CLI scripts in `scripts/*.js` are thin wrappers: parse argv, call a
  `lib/` function, print JSON, set `process.exit` codes. Keep stage logic
  in `lib/`, not duplicated across CLI scripts.
- Tests must use `tests/testUtils.js#freshWorkItemId` for isolated,
  collision-free work-item ids and clean up with `cleanupWorkItem` in a
  `finally` block so `artifacts/` stays empty between runs.
