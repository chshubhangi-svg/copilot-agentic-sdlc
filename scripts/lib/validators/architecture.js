// Structural validator for artifacts/{id}/architecture/architecture.md

const REQUIRED_SECTIONS = ['Overview', 'Diagram', 'Key Decisions', 'Alternatives Considered', 'Risks'];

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
  if (!/```mermaid/.test(content)) {
    errors.push('"Diagram" section must include a ```mermaid fenced code block.');
  }
  if (!/FR-\d+|NFR-\d+/.test(content)) {
    errors.push('Key Decisions should reference at least one FR-n/NFR-n requirement id.');
  }
  return { valid: errors.length === 0, errors, needsClarification: false };
}
