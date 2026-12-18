// Structural validator for artifacts/{id}/code-review/code-review.md

const REQUIRED_SECTIONS = ['Findings', 'Verdict'];
const ALLOWED_SEVERITIES = ['blocker', 'major', 'minor', 'info'];

function findSections(content) {
  return [...content.matchAll(/^##\s+(.+?)\s*$/gm)].map((m) => m[1].trim());
}

export function validate(content) {
  const errors = [];
  const present = new Set(findSections(content));
  for (const section of REQUIRED_SECTIONS) {
    if (!present.has(section)) {
      errors.push(`Missing required section: "## ${section}".`);
    }
  }
  const findingBlocks = [...content.matchAll(/^###\s+.+$/gm)];
  if (findingBlocks.length === 0 && !/no findings/i.test(content)) {
    errors.push('"Findings" must list findings as "### " entries, or explicitly state "No findings".');
  }
  for (const block of findingBlocks) {
    const idx = block.index;
    const end = content.indexOf('\n###', idx + 1);
    const text = content.slice(idx, end === -1 ? undefined : end);
    const hasSeverity = ALLOWED_SEVERITIES.some((s) => new RegExp(`severity\\s*:\\s*${s}`, 'i').test(text));
    const hasEvidence = /evidence\s*:/i.test(text);
    if (!hasSeverity) errors.push(`Finding "${block[0]}" is missing a Severity (one of ${ALLOWED_SEVERITIES.join(', ')}).`);
    if (!hasEvidence) errors.push(`Finding "${block[0]}" is missing an Evidence reference.`);
  }
  return { valid: errors.length === 0, errors, needsClarification: false };
}
