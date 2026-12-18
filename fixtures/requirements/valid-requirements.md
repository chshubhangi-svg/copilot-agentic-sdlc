## Overview

Add a Dark Mode toggle to Settings > Appearance so users can switch
between light and dark themes, with the preference persisted per user.

## Stakeholders

- End users (all authenticated users)
- Product Manager (pm@example.com)
- Front-end team (owns Settings > Appearance)

## Scope

In scope: a UI toggle, a per-user persisted preference, and applying the
theme across the app shell. Out of scope is listed below.

## Assumptions

- The existing user profile preference store can hold a new `theme` field.
- No new backend service is required.

## Constraints

- Must not regress the existing print stylesheet.
- Must work without a page reload.

## Dependencies

- User profile preference service (existing).

## Sources

- Jira: fetched PROJ-123 (synthetic fixture)
- Confluence: fetched appearance-settings (synthetic fixture)

## Functional Requirements

### FR-1: Dark mode toggle in Settings

- Priority: Must
- Source: PROJ-123 description
- Discovery: Users find the toggle at Settings > Appearance, next to the existing Font Size and Compact Layout controls.
- Acceptance Criteria:
  - Given a signed-in user on Settings > Appearance, when the page loads, then a "Dark Mode" toggle is visible.
  - Given the user turns the toggle on, when the toggle is switched, then the UI switches to the dark theme without a reload.

### FR-2: Preference persists across sessions

- Priority: Must
- Source: PROJ-123 acceptance criteria
- Discovery: No separate discovery step; this is the persisted result of using FR-1.
- Acceptance Criteria:
  - Given a user enabled Dark Mode, when they log in again on another device, then Dark Mode is still enabled.

## Non-Functional Requirements

### NFR-1: Theme switch latency

- Category: Performance
- Source: Inferred from "without a page reload" constraint
- Target: Theme switch completes within 200ms of toggling, measured on the settings page.

### NFR-2: Accessibility contrast

- Category: Accessibility
- Source: Assumption (not explicitly confirmed by PM)
- Target: Unconfirmed — needs clarification on required contrast ratio (WCAG AA vs AAA).

## Security Requirements

- The theme preference is not sensitive data but must still be written only
  to the authenticated user's own profile record (no cross-user writes).

## Existing Functionality & Reuse Opportunities

- Reuse the existing user profile preference store (per Confluence fixture)
  instead of introducing a new persistence mechanism.

## Out of Scope

- Automatic theme switching based on OS setting or time of day.
- Per-device (non-persisted) theme overrides.

## Glossary

- Theme: the set of colors applied to the UI (light or dark).

## Open Questions

- None
