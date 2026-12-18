// Structural validator for artifacts/{id}/requirements/requirements.md.
// Checks structure, ID sequencing, source references, and GWT acceptance
// criteria — never fixed word/requirement counts (counts are a smell, not
// a quality signal).

const REQUIRED_SECTIONS = [
  'Overview',
  'Stakeholders',
  'Scope',
  'Assumptions',
  'Constraints',
  'Dependencies',
  'Sources',
  'Functional Requirements',
  'Non-Functional Requirements',
  'Security Requirements',
  'Existing Functionality & Reuse Opportunities',
  'Out of Scope',
  'Glossary',
  'Open Questions',
];

const ALLOWED_SOURCE_STATUSES = [
  'fetched',
  'fetch-failed',
  'not-configured',
  'user-provided-brief',
  'synthetic-fixture',
];

function findSections(content) {
  const matches = [...content.matchAll(/^##\s+(.+?)\s*$/gm)];
  return matches.map((m) => m[1].trim());
}

function sectionBody(content, heading) {
  const re = new RegExp(`^##\\s+${heading.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`, 'm');
  const match = re.exec(content);
  if (!match) return null;
  const start = match.index + match[0].length;
  const rest = content.slice(start);
  const next = rest.search(/^##\s+/m);
  return next === -1 ? rest : rest.slice(0, next);
}

function validateIdBlocks(content, errors, { heading, prefix, requiredFields }) {
  const body = sectionBody(content, heading);
  if (!body) return;
  const blockRe = new RegExp(`^###\\s+${prefix}-(\\d+):.*$`, 'gm');
  const ids = [];
  let match;
  while ((match = blockRe.exec(body))) {
    ids.push({ n: Number(match[1]), index: match.index });
  }
  if (ids.length === 0) {
    errors.push(`"${heading}" must contain at least one ${prefix}-n entry.`);
    return;
  }
  const seen = new Set();
  for (const { n } of ids) {
    if (seen.has(n)) {
      errors.push(`${prefix}-${n} is duplicated in "${heading}".`);
    }
    seen.add(n);
  }
  const expected = [...Array(ids.length)].map((_, i) => i + 1);
  const actual = [...seen].sort((a, b) => a - b);
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    errors.push(
      `${prefix} ids in "${heading}" must be sequential starting at 1 with no gaps; found [${actual.join(', ')}].`
    );
  }
  for (let i = 0; i < ids.length; i++) {
    const blockStart = ids[i].index;
    const blockEnd = i + 1 < ids.length ? ids[i + 1].index : body.length;
    const block = body.slice(blockStart, blockEnd);
    for (const field of requiredFields) {
      if (!new RegExp(`-\\s*${field}\\s*:`, 'i').test(block)) {
        errors.push(`${prefix}-${ids[i].n} is missing required field "${field}:".`);
      }
    }
  }
  return body;
}

export function validate(content) {
  const errors = [];
  const present = new Set(findSections(content));
  for (const section of REQUIRED_SECTIONS) {
    if (!present.has(section)) {
      errors.push(`Missing required section: "## ${section}".`);
    }
  }

  validateIdBlocks(content, errors, {
    heading: 'Functional Requirements',
    prefix: 'FR',
    requiredFields: ['Priority', 'Source', 'Acceptance Criteria'],
  });
  const frBody = sectionBody(content, 'Functional Requirements') || '';
  if (/###\s+FR-\d+/.test(frBody)) {
    const blocks = frBody.split(/^###\s+FR-\d+:/m).slice(1);
    blocks.forEach((block, i) => {
      if (!/given/i.test(block) || !/when/i.test(block) || !/then/i.test(block)) {
        errors.push(`FR-${i + 1} acceptance criteria must include Given/When/Then.`);
      }
    });
  }

  validateIdBlocks(content, errors, {
    heading: 'Non-Functional Requirements',
    prefix: 'NFR',
    requiredFields: ['Category', 'Source', 'Target'],
  });

  const sourcesBody = sectionBody(content, 'Sources') || '';
  const sourceLines = sourcesBody
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.startsWith('-'));
  if (sourceLines.length === 0) {
    errors.push('"Sources" section must list at least one source with a status.');
  } else {
    for (const line of sourceLines) {
      const hasStatus = ALLOWED_SOURCE_STATUSES.some((s) => line.toLowerCase().includes(s));
      if (!hasStatus) {
        errors.push(
          `Source line "${line}" must report one of: ${ALLOWED_SOURCE_STATUSES.join(', ')}.`
        );
      }
    }
  }

  const openQuestionsBody = sectionBody(content, 'Open Questions') || '';
  const openItems = openQuestionsBody
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => /^[-*]\s+\S/.test(l));
  const unresolved = openItems.filter((l) => !/^[-*]\s*none\b/i.test(l));
  const needsClarification = unresolved.length > 0;

  return { valid: errors.length === 0, errors, needsClarification };
}
