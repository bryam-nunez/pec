---
id: TASK-040
title: Float train details over the map while keeping the assistant available
status: Done
assignee:
  - '@codex'
created_date: '2026-12-19T23:18:08Z'
updated_date: '2026-12-19T23:49:50Z'
labels: []
dependencies: []
modified_files:
  - app/ui/control-center/control-center.stories.tsx
  - app/ui/control-center/control-center.tsx
  - app/ui/control-center/railway-map/railway-map.tsx
  - app/ui/control-center/railway-map/train-camera.test.ts
  - app/ui/control-center/railway-map/train-camera.ts
  - app/ui/control-center/railway-map/train-interactions.ts
  - app/ui/control-center/train-journey.tsx
  - app/ui/control-center/train-panel.tsx
  - docs/architecture.md
  - docs/development.md
ordinal: 40000
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 One expanded floating card holds existing details and scrollable stops without replacing the assistant
- [x] #2 Center selections in the clear map area and keep controls reachable at narrow widths
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Place the existing train panel in a responsive map overlay, account for its footprint when centering, and verify selection and dismissal on desktop and phone.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Reviewed completed criteria and verification recorded in d348bbc.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
The expanded card floats at left or above the controls on narrow maps. Replayed 27644 in Chromium at 1280 and 390 pixels. The same assistant remained mounted, map dimensions stayed fixed, stops scrolled and Escape cleared the card and route. Both marker offsets were under one pixel. All 169 tests and structural checks passed.
<!-- SECTION:FINAL_SUMMARY:END -->
