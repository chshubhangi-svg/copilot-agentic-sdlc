#!/usr/bin/env node
// Usage: node scripts/init-run.js <jira-key|--local "Feature title">
//   node scripts/init-run.js PROJ-123
//   node scripts/init-run.js --local "Dark mode toggle"

import { parseWorkItemId, makeLocalRunId } from './lib/workItem.js';
import { initRun } from './lib/checkpoint.js';

function main(argv) {
  let workItemId;
  if (argv[0] === '--local') {
    const title = argv.slice(1).join(' ');
    if (!title) {
      console.error('Usage: node scripts/init-run.js --local "Feature title"');
      process.exit(2);
    }
    workItemId = makeLocalRunId(title);
  } else if (argv[0]) {
    workItemId = parseWorkItemId(argv[0]).id;
  } else {
    console.error('Usage: node scripts/init-run.js <JIRA-KEY> | --local "Feature title"');
    process.exit(2);
  }

  const checkpoint = initRun(workItemId);
  console.log(JSON.stringify({ workItemId, checkpoint }, null, 2));
}

main(process.argv.slice(2));
