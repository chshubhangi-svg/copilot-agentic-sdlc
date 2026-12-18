#!/usr/bin/env node
// Usage: node scripts/validate-stage.js <work-item-id> <stage-key>
// Validates the stage artifact and, if valid, moves the stage to
// pending_approval. Exits non-zero on validation failure so it can be used
// as a CI-style gate.

import { submitStageForApproval } from './lib/stageGate.js';
import { STAGE_KEYS } from './lib/stages.js';

function main([workItemId, stageKey]) {
  if (!workItemId || !stageKey) {
    console.error(`Usage: node scripts/validate-stage.js <work-item-id> <${STAGE_KEYS.join('|')}>`);
    process.exit(2);
  }
  const result = submitStageForApproval(workItemId, stageKey);
  console.log(JSON.stringify(result, null, 2));
  if (result.needsClarification || !result.valid) {
    process.exit(1);
  }
}

main(process.argv.slice(2));
