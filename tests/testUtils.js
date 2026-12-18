import fs from 'node:fs';
import { runRoot } from '../scripts/lib/paths.js';

let counter = 0;

/** A fresh, valid local work-item id for a single test, guaranteed unique. */
export function freshWorkItemId(label = 'test') {
  counter += 1;
  const stamp = Date.now().toString().slice(-10).padStart(14, '0');
  return `local-${label}-${stamp}${String(counter).padStart(3, '0')}`;
}

export function cleanupWorkItem(workItemId) {
  fs.rmSync(runRoot(workItemId), { recursive: true, force: true });
}

export function writeArtifactFile(workItemId, relativeArtifactPath, content) {
  const dest = `${runRoot(workItemId)}/${relativeArtifactPath}`;
  fs.mkdirSync(dest.slice(0, dest.lastIndexOf('/')), { recursive: true });
  fs.writeFileSync(dest, content, 'utf8');
}
