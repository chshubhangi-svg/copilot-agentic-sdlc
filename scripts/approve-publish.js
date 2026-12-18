#!/usr/bin/env node
// Usage: node scripts/approve-publish.js <work-item-id>
// Records the separate, explicit approval required before the
// pr-preparation agent may push a branch or create a real draft PR.

import { approvePublish } from './lib/publishApproval.js';

function main([workItemId]) {
  if (!workItemId) {
    console.error('Usage: node scripts/approve-publish.js <work-item-id>');
    process.exit(2);
  }
  console.log(JSON.stringify(approvePublish(workItemId), null, 2));
}

main(process.argv.slice(2));
