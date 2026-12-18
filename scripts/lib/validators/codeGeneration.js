// Structural validator for artifacts/{id}/code-generation/code-generation-report.md

const REQUIRED_SECTIONS = ['Summary', 'Files Changed', 'Requirement Mapping', 'Deviations From Plan'];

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
  const filesLines = (content.match(/^-\s+.+$/gm) || []).length;
  if (!/##\s+Files Changed/.test(content) || filesLines === 0) {
    errors.push('"Files Changed" must list at least one changed file.');
  }
  if (!/T\d+/.test(content)) {
    errors.push('Report must reference at least one T-n task id from the approved plan.');
  }
  return { valid: errors.length === 0, errors, needsClarification: false };
}
