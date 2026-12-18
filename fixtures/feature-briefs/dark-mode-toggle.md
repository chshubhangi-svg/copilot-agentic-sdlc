# Feature Brief: Dark Mode Toggle (Synthetic, no Jira)

This is a synthetic local feature brief used by the offline demo and by
anyone who wants to run the Requirements Agent without any ticketing
system configured.

## Summary

Add a dark mode toggle to the application's settings page so users can
switch between light and dark themes. The preference should persist
across sessions.

## Why

Several users have asked for a dark theme to reduce eye strain in
low-light environments. Competing products in this space already offer
this as a standard setting.

## Notes

- The toggle should be discoverable from Settings → Appearance.
- Persist the preference per-user (not just per-browser-session).
- No backend changes are anticipated; this is a front-end/preferences
  feature only.
- Out of scope: automatic theme switching based on OS/time of day.
