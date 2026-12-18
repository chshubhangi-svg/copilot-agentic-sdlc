#!/usr/bin/env node
// Usage: node scripts/reject-stage.js <work-item-id> <stage-key> ["feedback"]
// Sends the stage back for revision; does not unlock the next stage.

import { rejectStage } from './lib/stageGate.js';

function main([workItemId, stageKey, ...feedback]) {
  if (!workItemId || !stageKey) {
    console.error('Usage: node scripts/reject-stage.js <work-item-id> <stage-key> ["feedback"]');
    process.exit(2);
  }
  const checkpoint = rejectStage(workItemId, stageKey, feedback.join(' '));
  console.log(JSON.stringify(checkpoint, null, 2));
}

main(process.argv.slice(2));
