---
id: TASK-058
title: Show Madrid fleet time and switch the workspace and map theme together
status: In Progress
assignee:
  - '@codex'
created_date: '2026-12-20T17:45:05Z'
updated_date: '2026-12-20T17:53:37Z'
labels: []
dependencies: []
references:
  - app/ui/control-center/control-center.tsx
  - app/ui/control-center/railway-map/create-map.ts
modified_files:
  - app/ui/control-center/control-center.test.tsx
  - app/ui/control-center/network-header.tsx
  - app/ui/control-center/control-center.tsx
  - app/ui/control-center/live-control-center.tsx
  - app/ui/control-center/railway-map/create-map.ts
  - app/ui/control-center/railway-map/railway-map.tsx
  - app/ui/control-center/workspace.css
  - app/globals.css
  - docs/development.md
ordinal: 58000
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Header shows fleet status and Madrid snapshot date and time, plus a link to the project repository.
- [x] #2 Theme follows system preference until a manual choice is saved locally.
- [x] #3 Map colors and interface update together without losing zoom, filters or selections.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Check snapshot formatting and connection states, add header actions, then verify both map palettes with a recorded fleet.
<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Added feed status and Madrid snapshot time, the GitHub link and a shared theme for the workspace and map. Checked system preference, toggling, zoom, filter and train selection, reload persistence and desktop and phone layouts in Chromium with a recorded fleet. All 213 tests and 12 structural rule suites passed. Production build passed with seven existing Effect warnings from vp check.
<!-- SECTION:FINAL_SUMMARY:END -->
