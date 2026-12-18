// Structural validator for artifacts/{id}/pr-preparation/pr.md
//
// `approved_for_publish` here is purely descriptive metadata written by the
// agent about its own stage; the binding, enforced gate lives in
// publishApproval.js / scripts/approve-publish.js and must never be
// satisfied by text in this file alone.

const REQUIRED_SECTIONS = ['Title', 'Description', 'Publish Status'];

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
  const title = (sectionBody(content, 'Title') || '').trim();
  if (!title) {
    errors.push('"Title" must not be empty.');
  }
  const publishStatus = (sectionBody(content, 'Publish Status') || '').trim();
  if (!/not published|published/i.test(publishStatus)) {
    errors.push('"Publish Status" must state "Not published" or "Published" (plus URL if published).');
  }
  if (/published/i.test(publishStatus) && !/not published/i.test(publishStatus) && !/https:\/\//.test(publishStatus)) {
    errors.push('A "Published" status must include the actual PR URL as evidence.');
  }
  return { valid: errors.length === 0, errors, needsClarification: false };
}
