#!/usr/bin/env node
// Usage: node scripts/approve-stage.js <work-item-id> <stage-key>
// Only succeeds if the stage is currently pending_approval. Unlocks the
// next stage on success.

import { approveStage } from './lib/stageGate.js';

function main([workItemId, stageKey]) {
  if (!workItemId || !stageKey) {
    console.error('Usage: node scripts/approve-stage.js <work-item-id> <stage-key>');
    process.exit(2);
  }
  const checkpoint = approveStage(workItemId, stageKey);
  console.log(JSON.stringify(checkpoint, null, 2));
}

main(process.argv.slice(2));
