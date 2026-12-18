## Overview

Introduce a `theme` preference (light|dark) read/written through the
existing user profile preference service, applied at the app shell level
via a CSS class on the root element.

## Diagram

```mermaid
flowchart LR
  A[Settings > Appearance] -- toggle --> B[ThemeContext]
  B -- persist --> C[User Profile Preference Service]
  B -- apply class --> D[App Shell Root]
```

## Key Decisions

- Store `theme` on the existing profile preference record (reuses FR-1/FR-2
  dependency instead of a new table) to satisfy FR-2 (cross-device persistence).
- Apply theme via a single root CSS class toggle to keep NFR-1 (200ms) achievable
  with no component re-render cascade.

## Alternatives Considered

- A new dedicated "theme-service": rejected, adds an extra network hop with
  no benefit over the existing preference service.

## Risks

- Existing print stylesheet assumes light-theme colors; must be verified
  not to regress per the Constraints in requirements.md.
