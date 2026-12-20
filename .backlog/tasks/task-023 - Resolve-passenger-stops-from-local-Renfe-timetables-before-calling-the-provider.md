---
id: TASK-023
title: >-
  Resolve passenger stops from local Renfe timetables before calling the
  provider
status: Done
assignee:
  - '@codex'
created_date: '2026-12-19T16:12:08Z'
updated_date: '2026-12-19T23:49:36Z'
labels: []
dependencies: []
references:
  - app/backend/ingestion/railway-data.ts
modified_files:
  - app/backend/ingestion/timetable.test.ts
  - .gitignore
  - scripts/timetables.py
  - app/interfaces/itinerary.ts
  - app/backend/ingestion/timetable.ts
  - app/backend/ingestion/railway-data.ts
  - app/api/trains/[id]/route.ts
  - app/ui/control-center/train-journey.tsx
  - app/ui/control-center/train-panel.test.tsx
  - scripts/test_timetables.py
  - docs/architecture.md
  - docs/railway-data.md
ordinal: 23000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Use downloaded schedules to save upstream requests for verified journeys without guessing incomplete or ambiguous routes.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Build a reproducible local index from both Renfe GTFS feeds, applying service calendars and exceptions.
- [x] #2 A unique date, identifier and endpoint match returns ordered scheduled stops without calling the provider. Uncertain matches retain the queued fallback.
- [x] #3 Distinguish scheduled stops in the panel and measure coverage on the saved fleet.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Test local resolution and fallback with synthetic schedules. Compile both local ZIPs into date-specific indexes using Python standard library. Match by reported Madrid date, service identifier, endpoints and available next stop. Resolve through railwayData before queued requests and label scheduled results. Measure saved requests on the study event.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Built 19–25 December daily indexes (5.1 MiB) offline from the two study ZIPs. Skipped 182 unusable commuter trip records across the week. All 345 saved reports passed the browser response schema, with 213 commuter and 89 other local matches and 43 simulated provider calls. No stop sequence differed from the direct matches in the study.

Reviewed completed criteria and verification recorded in 205374a.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
The passenger endpoint and shared chat interface resolve scheduled stops locally before using provider quota. Importer test, 86 application tests, eight rule suites and build passed. Five existing Effect warnings remain. Indexes require manual refresh. Overnight and split trips are not reconstructed. Awaiting human review.
<!-- SECTION:FINAL_SUMMARY:END -->
