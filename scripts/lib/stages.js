// Ordered stage definitions shared by the CLI scripts, the agents, and the
// tests. This is the single source of truth for stage order and the
// artifact each stage must produce before it can pass its gate.

export const STAGES = [
  {
    key: 'requirements',
    label: 'Requirements',
    artifact: 'requirements/requirements.md',
    validator: 'requirements',
  },
  {
    key: 'architecture',
    label: 'Architecture',
    artifact: 'architecture/architecture.md',
    validator: 'architecture',
  },
  {
    key: 'design-review',
    label: 'Design Review',
    artifact: 'design-review/design-review.md',
    validator: 'designReview',
  },
  {
    key: 'planning',
    label: 'Implementation Planning',
    artifact: 'planning/plan.md',
    validator: 'plan',
  },
  {
    key: 'code-generation',
    label: 'Code Generation',
    artifact: 'code-generation/code-generation-report.md',
    validator: 'codeGeneration',
  },
  {
    key: 'code-review',
    label: 'Code Review',
    artifact: 'code-review/code-review.md',
    validator: 'codeReview',
  },
  {
    key: 'test-execution',
    label: 'Test Execution',
    artifact: 'test-execution/test-report.md',
    validator: 'testReport',
  },
  {
    key: 'pr-preparation',
    label: 'PR Preparation',
    artifact: 'pr-preparation/pr.md',
    validator: 'pr',
  },
];

export const STAGE_KEYS = STAGES.map((s) => s.key);

export function stageIndex(stageKey) {
  const idx = STAGE_KEYS.indexOf(stageKey);
  if (idx === -1) {
    throw new Error(`Unknown stage "${stageKey}". Valid stages: ${STAGE_KEYS.join(', ')}`);
  }
  return idx;
}

export function stageByKey(stageKey) {
  return STAGES[stageIndex(stageKey)];
}

export function previousStage(stageKey) {
  const idx = stageIndex(stageKey);
  return idx === 0 ? null : STAGES[idx - 1];
}

export function nextStage(stageKey) {
  const idx = stageIndex(stageKey);
  return idx === STAGES.length - 1 ? null : STAGES[idx + 1];
}

// Statuses a stage checkpoint can hold. Only "approved" ever unlocks the
// next stage; every other status blocks progression.
export const STATUSES = Object.freeze({
  NOT_STARTED: 'not_started',
  IN_PROGRESS: 'in_progress',
  NEEDS_CLARIFICATION: 'needs_clarification',
  PENDING_APPROVAL: 'pending_approval',
  APPROVED: 'approved',
  REJECTED: 'rejected',
});
