---
description: "Standalone entry point: gather requirements only, from a Jira issue key or a feature brief, without running the rest of the SDLC workflow."
agent: requirements-agent
argument-hint: "A Jira issue key (e.g. PROJ-123) or a short feature brief / path to a brief file"
---
Gather requirements for the work item the user provided after this command
(a Jira issue key such as `PROJ-123`, or a short feature brief / path to a
brief file such as [a sample brief](../../fixtures/feature-briefs/dark-mode-toggle.md)).
Write `artifacts/{work-item-id}/requirements/requirements.md` following the
structure and sourcing rules in your agent instructions.

If this is a Jira key, validate it and use it as the work-item id. If it is
a free-text brief with no Jira key, assign a local run id first (the
orchestrator or `node scripts/init-run.js --local "<title>"` does this —
do not invent an id yourself).

If you need clarification before you can produce a complete, unambiguous
requirements document, ask up to 5 questions and stop rather than guessing.
