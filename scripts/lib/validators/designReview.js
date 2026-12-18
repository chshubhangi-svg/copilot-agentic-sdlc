// Structural validator for artifacts/{id}/design-review/design-review.md

const REQUIRED_SECTIONS = ['Findings', 'Required Changes', 'Verdict'];
const ALLOWED_VERDICTS = ['approved', 'approved with changes', 'rejected'];

function findSections(content) {
  return [...content.matchAll(/^##\s+(.+?)\s*$/gm)].map((m) => m[1].trim());
}

function sectionBody(content, heading) {
  const re = new RegExp(`^##\\s+${heading}\\s*$`, 'm');
  const match = re.exec(content);
  if (!match) return null;
  const rest = content.slice(match.index + match[0].length);
  const next = rest.search(/^##\s+/m);
  return next === -1 ? rest : rest.slice(0, next);
}

export function validate(content) {
  const errors = [];
  const present = new Set(findSections(content));
  for (const section of REQUIRED_SECTIONS) {
    if (!present.has(section)) {
      errors.push(`Missing required section: "## ${section}".`);
    }
  }
  const verdictBody = (sectionBody(content, 'Verdict') || '').trim().toLowerCase();
  const verdict = ALLOWED_VERDICTS.find((v) => verdictBody.includes(v));
  if (!verdict) {
    errors.push(`"Verdict" must state one of: ${ALLOWED_VERDICTS.join(', ')}.`);
  }
  return { valid: errors.length === 0, errors, needsClarification: false, verdict };
}
