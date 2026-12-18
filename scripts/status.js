#!/usr/bin/env node
// Usage: node scripts/status.js <work-item-id>
// Prints the current checkpoint and full version history for a run so a
// fresh chat/session can see exactly where the run stands.

import { readCheckpoint, readHistory } from './lib/checkpoint.js';
import { readPublishApproval } from './lib/publishApproval.js';

function main([workItemId]) {
  if (!workItemId) {
    console.error('Usage: node scripts/status.js <work-item-id>');
    process.exit(2);
  }
  const checkpoint = readCheckpoint(workItemId);
  if (!checkpoint) {
    console.log(JSON.stringify({ workItemId, checkpoint: null, message: 'No run found. Use init-run.js first.' }, null, 2));
    return;
  }
  console.log(
    JSON.stringify(
      {
        workItemId,
        checkpoint,
        history: readHistory(workItemId),
        publishApproval: readPublishApproval(workItemId),
      },
      null,
      2
    )
  );
}

main(process.argv.slice(2));
