---
description: "Full workflow entry point: run a Jira issue or feature brief through every SDLC stage (requirements, architecture, design review, planning, code generation, code review, test execution, PR preparation) with explicit approval gates between stages."
agent: sdlc-orchestrator
argument-hint: "A Jira issue key (e.g. PROJ-123) or a short feature brief"
---
Run the full SDLC workflow for the work item the user provided after this
command (a Jira issue key, or a feature brief). Resolve/initialize the
work-item id, check for an existing checkpoint to resume from, then drive
each stage in order through its specialist subagent, pausing for explicit
approval (or clarification) after every stage as described in your agent
instructions.

Never advance past `pending_approval` without an explicit approve
instruction from the user, and never publish a branch or PR without the
separate publish approval described in the pr-preparation-agent.
