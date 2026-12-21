# copilot-agentic-sdlc

A GitHub Copilot custom-agent workflow that takes a Jira issue or feature
brief through requirements, architecture, design review, implementation
planning, code generation, code review, test execution, and PR
preparation — with explicit human approval gates between every stage.

This is a **greenfield** project: it does not import or depend on any
other coding-agent's configuration, prompts, scripts, state, or artifacts.

## How it works

- Eight specialist **custom agents** (`.github/agents/*.agent.md`), one per
  stage, plus one **`sdlc-orchestrator`** that delegates to them in order
  and enforces approval gates.
- Two **prompts** (`.github/prompts/*.prompt.md`): `gather-requirements`
  (requirements only) and `run-sdlc` (the full workflow).
- A small set of **deterministic Node.js scripts** (`scripts/`, zero
  dependencies) that validate work-item ids, validate each stage's
  artifact structure, and manage versioned checkpoint state. Agents call
  these scripts instead of re-implementing gating logic themselves.
- Everything a run produces lives under `artifacts/{work-item-id}/` and is
  **git-ignored** — it can contain content sourced from Jira/Confluence and
  must never be committed.

## Workflow stages

| # | Stage | Agent | Artifact |
|---|---|---|---|
| 1 | Requirements | `requirements-agent` | `requirements/requirements.md` |
| 2 | Architecture | `architecture-agent` | `architecture/architecture.md` |
| 3 | Design Review | `design-review-agent` | `design-review/design-review.md` |
| 4 | Implementation Planning | `planning-agent` | `planning/plan.md` |
| 5 | Code Generation | `code-generation-agent` | `code-generation/code-generation-report.md` |
| 6 | Code Review | `code-review-agent` | `code-review/code-review.md` |
| 7 | Test Execution | `test-execution-agent` | `test-execution/test-report.md` |
| 8 | PR Preparation | `pr-preparation-agent` | `pr-preparation/pr.md` |

A stage can only be entered once its predecessor's checkpoint is
`approved`. Passing structural validation only reaches `pending_approval`
— a human (or the orchestrator acting on an explicit human instruction)
must separately approve or reject each stage. An artifact with unresolved
open questions is marked `needs_clarification`, which blocks progression
exactly like a rejection does. Publishing a real PR requires a further,
separate approval beyond approving the `pr-preparation` stage itself (see
below).

## Setup

No install step: Node.js >= 18 built-ins only, zero dependencies.

```powershell
node --version   # >= 18
```

## Commands

```powershell
npm test                 # run all automated checks (node --test)
npm run demo              # offline, fixture-driven demo of the stage-gate state machine
npm start                 # serve the SCRUM-1 quiz app (app/) at http://localhost:8080/

npm run init-run -- PROJ-123                       # start a run for a Jira key
npm run init-run -- --local "Dark mode toggle"      # start a run for a local brief
npm run status -- <work-item-id>                    # see current checkpoint + history
npm run validate-stage -- <work-item-id> <stage>    # validate a stage artifact -> pending_approval
npm run approve-stage -- <work-item-id> <stage>     # approve a pending_approval stage
npm run reject-stage -- <work-item-id> <stage> "feedback"
npm run approve-publish -- <work-item-id>           # separate approval required before a PR can be published
```

Stage keys: `requirements`, `architecture`, `design-review`, `planning`,
`code-generation`, `code-review`, `test-execution`, `pr-preparation`.

## Using it in VS Code

- `/run-sdlc PROJ-123` (or a feature brief) — runs the full workflow via
  the `sdlc-orchestrator` agent.
- `/gather-requirements <brief or Jira key>` — runs only the Requirements
  Agent, standalone.
- Each specialist agent is also directly selectable in the agent picker,
  for the manual stage-by-stage fallback flow when a session doesn't
  support subagent delegation.

## Verification

Automated (run with `npm test` / `npm run demo`):

- Work-item id validation (Jira key vs. assigned local run id; rejects
  unsafe/arbitrary strings) — `tests/workItem.test.js`.
- Stage-gate mechanics: locked/unlocked stages, pending_approval →
  approved unlocking the next stage, rejection blocking progression and
  requiring revision + resubmission — `tests/stageGate.test.js`,
  `scripts/run-offline-demo.js` (Scenario A/D).
- Missing information triggers `needs_clarification` and blocks
  progression — `tests/stageGate.test.js`, demo Scenario C.
- A standalone requirements-only run with no Jira/Confluence credentials
  reports `not-configured` accurately rather than fabricating a fetch —
  demo Scenario B.
- A fresh read of the saved checkpoint reconstructs exactly what a new
  chat session would see (resume) — `tests/checkpointResume.test.js`,
  demo Scenario E.
- PR preparation works fully offline, and publishing is blocked until a
  second, explicit `approve-publish` action is taken (stage approval alone
  is not enough) — `tests/publishGate.test.js`, demo Scenario A.
- Structural validators for every stage artifact (required sections, id
  sequencing, required fields, controlled vocabulary) —
  `tests/requirementsValidator.test.js`, `tests/stageValidators.test.js`.

Manual / not automatable here (require a live VS Code Copilot session):

- Confirming `/run-sdlc` and `/gather-requirements` resolve to the intended
  agent in the actual agent picker (verify via **Chat: Run Prompt...** or
  typing `/` in chat).
- Confirming a live, connected `github` MCP connection (see
  `.vscode/mcp.json`) is correctly read by the PR
  Preparation/Test Execution Agents (not exercised here — requires
  a GitHub PAT entered at the secure input prompt).
- End-to-end review of agent-authored prose quality (clarity of findings,
  usefulness of a drafted PR description, etc.) — the validators check
  structure and traceability, not writing quality.

## Jira/Confluence (REST API) and MCP servers

Jira and Confluence are read through the Atlassian Cloud REST API, not an
MCP server. Neither this nor the `github` MCP server is required for
`npm test` / `npm run demo`.

- **Atlassian REST fetch** — `scripts/fetch-atlassian.js` makes only HTTPS
  GET requests and saves JSON under `artifacts/{work-item-id}/sources/`,
  which the Requirements Agent then reads. Setup:
  ```powershell
  Copy-Item .env.example .env
  # edit .env: ATLASSIAN_URL, ATLASSIAN_USERNAME (account email), ATLASSIAN_API_TOKEN
  npm run fetch-atlassian -- SCRUM-1
  npm run fetch-atlassian -- SCRUM-1 --confluence-page 12345 --confluence-search "quiz"
  ```
  `.env` is git-ignored — never commit it. A non-placeholder `JIRA_*` or
  `CONFLUENCE_*` value overrides the shared setting for that product. Use
  credentials that support Basic auth against the direct `*.atlassian.net`
  site; Data Center and scoped tokens that require the `api.atlassian.com`
  gateway are not supported. Files written: `jira-issue.json`,
  `jira-comments.json`, `confluence-page-<id>.json`,
  `confluence-search-<n>.json`. Never used to write back to Jira/Confluence.
- **`github`** — hosted server at `api.githubcopilot.com/mcp/`. The first
  time a `github/*` tool is used, VS Code prompts for a GitHub Personal
  Access Token (repo + workflow scopes) via a secure input box and stores
  it in VS Code's secret storage — never in this repo. Used read-only by
  the Test Execution Agent (checking CI/workflow status) and by the PR
  Preparation Agent for the gated publish step, after
  `scripts/approve-publish.js` has been run.

To verify Atlassian access, run `npm run fetch-atlassian -- <ISSUE-KEY>`;
each file is reported as `fetched` or `fetch-failed` with the reason.

## Known limitations

- The Atlassian fetch needs a filled-in `.env` (copied from `.env.example`);
  the `github` server requires a PAT with
  `repo`/`workflow` scopes entered at the VS Code input prompt. Neither
  credential can be supplied by this repo itself.
- The offline demo exercises the deterministic stage-gate mechanics with
  fixture artifacts; it does not invoke any Copilot agent/LLM, since that
  requires a live chat session.
- `scripts/` validators are structural (sections, ids, required fields,
  controlled vocabulary), not semantic — they cannot verify that an
  agent's prose is factually correct, only that it has the required shape
  and traceability.
- Code Generation/Review/Test Execution agents operate on whatever target
  codebase the orchestrator is run against; this repository itself has no
  target application code to modify.
