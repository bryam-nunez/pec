---
id: TASK-025
title: Highlight rail sections and show estimated connections
status: Done
assignee:
  - '@codex'
created_date: '2026-12-19T16:45:27Z'
updated_date: '2026-12-19T23:49:38Z'
labels: []
dependencies: []
references:
  - app/ui/control-center/railway-map/create-map.ts
modified_files:
  - app/backend/ingestion/railway-path.test.ts
  - scripts/timetables.py
  - app/interfaces/rail-path.ts
  - app/backend/ingestion/timetable.ts
  - app/backend/ingestion/railway-path.ts
  - app/backend/ingestion/railway-data.ts
  - app/api/trains/[id]/route.ts
  - app/ui/control-center/railway-map/create-map.ts
  - app/ui/control-center/railway-map/train-interactions.ts
  - app/ui/control-center/railway-map/railway-map.tsx
  - app/ui/control-center/use-rail-path.ts
  - app/ui/control-center/train-panel.tsx
  - app/ui/control-center/control-center.tsx
  - app/ui/control-center/train-journey.tsx
  - scripts/test_timetables.py
  - docs/architecture.md
  - docs/railway-data.md
  - app/ui/control-center/railway-map/track-features.test.ts
  - app/ui/control-center/railway-map/track-features.ts
ordinal: 25000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Distinguish known track from estimated links for passengers.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Clear stale selections, report partial or unavailable paths and keep stops usable.
- [x] #2 Check complete and incomplete routes with saved responses and compare the results.
- [x] #3 Prefer local rail paths, fall back through the queue and keep confirmed sections separate. Show dashed estimates only across internal gaps and explain them in the panel.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Test connected ranges with a complete and broken path. Import commuter shapes and align to the matched rail stops. Request fallback geometry separately so stops remain independent. Draw each accepted line separately below train markers, update coverage on selection and compare saved 03153 and 05817.

Passenger review selected B. Derive dashed links only in the map layer.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Verified saved reports in the resolver and injected the results in local Storybook. MapLibre rendered one section for 03153 and five for 05817. Projected breaks at overview zoom measured 1.2, 23.2, 0.6 and 13.5 px. Closing cleared the line.

Reviewed completed criteria and verification recorded in 5233528.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Prefer aligned local rail shapes, otherwise use the shared queue. Keep known sections solid and draw estimated links only in the browser. Confirmed zero connectors on 03153 and four on 05817 in MapLibre. Closing clears both layers. Awaiting human review.
<!-- SECTION:FINAL_SUMMARY:END -->
