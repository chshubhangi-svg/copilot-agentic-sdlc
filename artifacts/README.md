# Run Artifacts (generated, not tracked)

Every SDLC run writes its deliverables and checkpoint state under:

```
artifacts/{work-item-id}/
  requirements/requirements.md
  architecture/architecture.md
  design-review/design-review.md
  planning/plan.md
  code-generation/code-generation-report.md
  code-review/code-review.md
  test-execution/test-report.md
  pr-preparation/pr.md
  .state/checkpoint.json
  .state/history.jsonl
  .state/publish-approval.json
```

This directory is intentionally excluded from version control (see
`.gitignore`) because it can contain content pulled from Jira/Confluence,
generated code review notes, or other data that should not be committed
as part of this tool's own repository. See [README.md](../README.md) for
how to run the offline demo, which writes under this same path.
