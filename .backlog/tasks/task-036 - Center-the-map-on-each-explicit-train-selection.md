---
id: TASK-036
title: Center the map on each explicit train selection
status: Done
assignee:
  - '@codex'
created_date: '2026-12-19T22:28:09Z'
updated_date: '2026-12-19T23:49:47Z'
labels: []
dependencies: []
modified_files:
  - app/ui/control-center/railway-map/railway-map.tsx
  - app/ui/control-center/railway-map/train-interactions.ts
  - docs/architecture.md
  - docs/development.md
  - app/ui/control-center/railway-map/train-camera.test.ts
  - app/ui/control-center/railway-map/train-camera.ts
ordinal: 36000
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Center dot and list selections including repeated selection, keeping zoom where possible
- [x] #2 Respect manual panning on subsequent fleet updates and leave empty clicks alone
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Unify the two selection callbacks, check camera constraints, and verify centering with a replay.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Reviewed completed criteria and verification recorded in bf9bbaf.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Centered dot and list selections using current fleet coordinates. Chromium replay measured zero pixel offset within rounding at zoom 12 and 14.5. A 90 px pan survived a refresh before reselection centered the same train. All 165 tests and structural checks passed.
<!-- SECTION:FINAL_SUMMARY:END -->
