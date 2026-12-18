## Ordered Tasks

### T1: Add `theme` field to preference service client

- File Scope: src/services/preferences.ts
- Requirement Mapping: FR-2

### T2: Add Dark Mode toggle to Settings > Appearance

- File Scope: src/pages/settings/Appearance.tsx
- Requirement Mapping: FR-1

### T3: Apply theme class at app shell root

- File Scope: src/app/ThemeProvider.tsx
- Requirement Mapping: FR-1, NFR-1

### T4: Verify print stylesheet is unaffected

- File Scope: src/styles/print.css
- Requirement Mapping: FR-1

## Requirement Mapping

| Requirement | Tasks |
|---|---|
| FR-1 | T2, T3, T4 |
| FR-2 | T1 |
| NFR-1 | T3 |
