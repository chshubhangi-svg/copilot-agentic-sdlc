## Overview

Add a Dark Mode toggle to Settings > Appearance so users can switch
between light and dark themes, with the preference persisted per user.

## Stakeholders

- End users
- Product Manager

## Scope

In scope: a UI toggle and a persisted preference.

## Assumptions

- The existing user profile preference store can hold a new `theme` field.

## Constraints

- Must not regress the existing print stylesheet.

## Dependencies

- User profile preference service (existing).

## Sources

- Jira: not-configured
- Confluence: not-configured

## Functional Requirements

### FR-1: Dark mode toggle in Settings

- Priority: Must
- Source: user-provided brief
- Discovery: Users find the toggle at Settings > Appearance.
- Acceptance Criteria:
  - Given a signed-in user on Settings > Appearance, when the page loads, then a "Dark Mode" toggle is visible.

## Non-Functional Requirements

### NFR-1: Theme switch latency

- Category: Performance
- Source: user-provided brief
- Target: Unconfirmed — needs clarification on acceptable latency.

## Security Requirements

- Preference writes must be scoped to the authenticated user.

## Existing Functionality & Reuse Opportunities

- Not yet researched; Confluence access was not configured for this run.

## Out of Scope

- Automatic theme switching based on OS setting.

## Glossary

- Theme: the set of colors applied to the UI.

## Open Questions

- Should the toggle also control emails/notifications theming, or only the web app UI?
- What contrast ratio (WCAG AA or AAA) must the dark theme meet?
