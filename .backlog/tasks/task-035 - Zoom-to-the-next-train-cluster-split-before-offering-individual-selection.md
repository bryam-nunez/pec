---
id: TASK-035
title: Zoom to the next train cluster split before offering individual selection
status: Done
assignee:
  - '@codex'
created_date: '2026-12-19T22:00:28Z'
updated_date: '2026-12-19T23:49:46Z'
labels: []
dependencies: []
modified_files:
  - app/ui/control-center/control-center.tsx
  - app/ui/control-center/railway-map/railway-map.tsx
  - app/ui/control-center/railway-map/train-interactions.ts
  - app/ui/control-center/railway-map/train-points.test.ts
  - app/ui/control-center/railway-map/train-points.ts
  - app/ui/control-center/train-panel.test.tsx
  - app/ui/control-center/train-panel.tsx
  - app/ui/control-center/train-selection.ts
  - docs/architecture.md
  - docs/development.md
  - app/ui/control-center/railway-map/cluster-choices.tsx
  - app/ui/control-center/railway-map/train-picker.test.ts
  - app/ui/control-center/railway-map/train-picker.ts
ordinal: 35000
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Center cluster clicks at the next split without changing the side panel or regular hover
- [x] #2 Stop automatic zoom near the Atocha screenshot scale. Offer individual trains on hover or tap there and at closer manual zoom levels.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Reproduce the group selection, use MapLibre expansion zoom, test overlapping reports and update the browser walkthrough.

Use one shared station-scale limit for cluster clicks and hover, keeping manual zoom available.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Reviewed completed criteria and verification recorded in ec9bd0e. TASK-039 additionally clears train selection on cluster clicks.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Automatic cluster zoom stops at 14.5. Manual zoom remains available. A Chromium replay at Atocha reached zoom 8, 12 and 14.5, kept the assistant open and allowed selection from three trains after a refresh. All 163 tests and structural checks passed. Touch hardware was not tested.
<!-- SECTION:FINAL_SUMMARY:END -->
