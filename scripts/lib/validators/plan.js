// Structural validator for artifacts/{id}/planning/plan.md

const REQUIRED_SECTIONS = ['Ordered Tasks', 'Requirement Mapping'];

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

  const taskIds = [...content.matchAll(/^###\s+T(\d+):/gm)].map((m) => Number(m[1]));
  if (taskIds.length === 0) {
    errors.push('"Ordered Tasks" must contain at least one T-n task.');
  } else {
    const expected = [...Array(taskIds.length)].map((_, i) => i + 1);
    if (JSON.stringify(taskIds) !== JSON.stringify(expected)) {
      errors.push(`Task ids must be sequential starting at T1 in order; found [${taskIds.map((t) => 'T' + t).join(', ')}].`);
    }
  }
  if (!/file scope/i.test(content)) {
    errors.push('Each task must declare a "File Scope".');
  }
  if (!/FR-\d+/.test(content)) {
    errors.push('"Requirement Mapping" must reference at least one FR-n id.');
  }
  return { valid: errors.length === 0, errors, needsClarification: false };
}
