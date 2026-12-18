// Structural validator for artifacts/{id}/test-execution/test-report.md

const REQUIRED_SECTIONS = ['Results', 'Coverage', 'Requirement-to-Test Traceability'];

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
  if (!/pass|fail/i.test(content)) {
    errors.push('"Results" must report a pass/fail outcome per check run.');
  }
  if (!/coverage/i.test(content)) {
    errors.push('"Coverage" must state a coverage figure or explicitly say it is unavailable.');
  }
  if (!/\|\s*FR-\d+/.test(content) && !/FR-\d+/.test(content)) {
    errors.push('"Requirement-to-Test Traceability" must reference at least one FR-n id.');
  }
  return { valid: errors.length === 0, errors, needsClarification: false };
}
