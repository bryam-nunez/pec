---
id: TASK-037
title: Restore the mainland overview with a Home button
status: Done
assignee:
  - '@codex'
created_date: '2026-12-19T22:39:07Z'
updated_date: '2026-12-19T23:49:47Z'
labels: []
dependencies: []
modified_files:
  - app/ui/control-center/railway-map/create-map.ts
  - app/ui/control-center/railway-map/railway-map.tsx
  - app/ui/control-center/railway-map/train-interactions.ts
  - docs/architecture.md
  - docs/development.md
ordinal: 37000
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Move map attribution to the bottom-left and show an accessible Home button on the bottom-right
- [x] #2 Home returns to the opening view, clears map selection and route, and restores the assistant
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Use MapLibre attribution positioning, reset the camera and selection together, and verify in the browser.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Reviewed completed criteria and verification recorded in 8229726.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Placed attribution at bottom left and Home at bottom right. Chromium replay confirmed the initial and restored camera matched exactly, all seven route features cleared and the assistant returned while the train remained visible. All 165 tests and structural checks passed.

Map attribution starts collapsed. Chromium measured 24 px closed and 259 px expanded with both MapLibre and OpenStreetMap credits visible.
<!-- SECTION:FINAL_SUMMARY:END -->
