---
description: "Use when reading or writing files under artifacts/{work-item-id}/: required structure for each stage deliverable and checkpoint state."
applyTo: "artifacts/**"
---

# Run Artifacts Conventions

- Never hand-construct a path under `artifacts/`. Always derive it from a
  validated work-item id via `scripts/lib/paths.js`.
- Each stage's primary deliverable must match the section/field structure
  enforced by its validator in `scripts/lib/validators/`:
  - `requirements/requirements.md` — see `validators/requirements.js`.
  - `architecture/architecture.md` — see `validators/architecture.js`.
  - `design-review/design-review.md` — see `validators/designReview.js`.
  - `planning/plan.md` — see `validators/plan.js`.
  - `code-generation/code-generation-report.md` — see `validators/codeGeneration.js`.
  - `code-review/code-review.md` — see `validators/codeReview.js`.
  - `test-execution/test-report.md` — see `validators/testReport.js`.
  - `pr-preparation/pr.md` — see `validators/pr.js`.
- `.state/checkpoint.json` and `.state/history.jsonl` are written only by
  `scripts/lib/checkpoint.js`. Treat them as read-only from an agent's
  perspective; use the CLI scripts (`validate-stage.js`, `approve-stage.js`,
  `reject-stage.js`, `approve-publish.js`) to change state.
- This entire directory is git-ignored (see root `.gitignore`). Do not
  attempt to commit it, and do not store secrets or credentials in it.
