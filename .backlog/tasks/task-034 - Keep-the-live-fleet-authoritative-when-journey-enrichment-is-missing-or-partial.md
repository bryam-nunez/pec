---
id: TASK-034
title: >-
  Keep the live fleet authoritative when journey enrichment is missing or
  partial
status: Done
assignee:
  - '@codex'
created_date: '2026-12-19T21:40:09Z'
updated_date: '2026-12-19T23:49:45Z'
labels: []
dependencies: []
references:
  - app/backend/ingestion/timetable.ts
modified_files:
  - app/api/trains/[id]/route.test.ts
  - app/api/trains/[id]/route.ts
  - app/backend/ingestion/railway-data.ts
  - app/backend/ingestion/railway-path.ts
  - app/backend/ingestion/railway-provider.test.ts
  - app/backend/ingestion/timetable-path.ts
  - app/backend/ingestion/timetable.test.ts
  - app/backend/ingestion/timetable.ts
  - app/interfaces/itinerary.ts
  - app/ui/control-center/control-center.tsx
  - app/ui/control-center/train-journey.tsx
  - app/ui/control-center/train-panel.test.tsx
  - app/ui/control-center/train-panel.tsx
  - app/ui/control-center/use-rail-path.ts
  - docs/architecture.md
  - docs/passenger-journeys.md
  - docs/railway-data.md
  - scripts/check-long-distance.ts
  - scripts/check-railway-coverage.ts
  - app/interfaces/journey.ts
  - app/ui/control-center/use-journey.ts
ordinal: 34000
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Passenger and chat lookups preserve the live train when stop or path data is unavailable or conflicts
- [x] #2 Show only supported track and stops on 27644 with the live Guadalajara destination and an explicit coverage boundary
- [x] #3 Revalidate updates and report journey coverage separately from internal gap estimates
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Protect live identity in the shared service, support verified partial trips, update both map and stops consumers and test the captured report.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Reviewed completed criteria and verification recorded in f5e60c7.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Kept SSE reports authoritative for passenger and chat journeys. Replayed 27644 in Chromium and verified Guadalajara remains the destination while 14 scheduled stops and track end at Chamartín. Offline checks found geometry for 197 of 231 commuter and 83 of 108 long-distance reports. All 159 tests, structural checks and production build passed. Five existing Effect API warnings remain.
<!-- SECTION:FINAL_SUMMARY:END -->
