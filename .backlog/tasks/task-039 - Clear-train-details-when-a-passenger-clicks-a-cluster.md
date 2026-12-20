---
id: TASK-039
title: Clear train details when a passenger clicks a cluster
status: Done
assignee:
  - '@codex'
created_date: '2026-12-19T23:08:24Z'
updated_date: '2026-12-19T23:49:49Z'
labels: []
dependencies: []
modified_files:
  - app/ui/control-center/railway-map/train-picker.test.ts
  - app/ui/control-center/railway-map/train-picker.ts
  - docs/architecture.md
  - docs/development.md
ordinal: 39000
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 A cluster click clears the selection like Escape before zooming or listing trains
- [x] #2 Hover preserves selection and refreshes do not reopen the previous train
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Exercise selection followed by cluster clicks, reuse the existing deselection callback and verify the map flow.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Reviewed completed criteria and verification recorded in 95c9bcb.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Cluster clicks clear selection before expanding or offering choices. Chromium verified hover preserved the route, clicks removed all seven route features and restored the assistant, and two choices opened at station scale. All 169 tests and structural checks passed.
<!-- SECTION:FINAL_SUMMARY:END -->
