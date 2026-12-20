---
id: TASK-038
title: Identify trains by line or service and destination
status: Done
assignee:
  - '@codex'
created_date: '2026-12-19T22:56:24Z'
updated_date: '2026-12-19T23:49:48Z'
labels: []
dependencies: []
modified_files:
  - app/interfaces/fleet.test.ts
  - app/interfaces/fleet.ts
  - app/ui/control-center/control-center.stories.tsx
  - app/ui/control-center/railway-map/cluster-choices.tsx
  - app/ui/control-center/railway-map/train-interactions.ts
  - app/ui/control-center/train-journey.tsx
  - app/ui/control-center/train-panel.test.tsx
  - app/ui/control-center/train-panel.tsx
  - docs/architecture.md
  - docs/development.md
  - scripts/capture-fleet.test.ts
  - app/backend/ingestion/fleet-parser.test.ts
  - app/ui/control-center/train-label.tsx
ordinal: 38000
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Preserve optional provider line, service and color without dropping live trains
- [x] #2 Show a readable colored badge, destination, next stop, delay and secondary train number in previews, cluster choices and details
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Check SSE decoding, share passenger labels and contrast logic, test missing fields and verify with recorded examples.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Reviewed completed criteria and verification recorded in 2545871.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
All 345 sample reports kept service names and 231 commuter lines. Chromium verified hover, a mixed cluster with synthetic positions, and train selection. Storybook opened C2 toward Guadalajara and restored the assistant. Colors represent provider services and may be shared across lines. All 169 tests and structural checks passed.
<!-- SECTION:FINAL_SUMMARY:END -->
