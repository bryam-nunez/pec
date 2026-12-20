---
id: TASK-024
title: Trim verified rail journeys and exclude bus legs
status: Done
assignee:
  - '@codex'
created_date: '2026-12-19T16:31:55Z'
updated_date: '2026-12-19T23:49:37Z'
labels: []
dependencies: []
references:
  - app/backend/ingestion/timetable.ts
modified_files:
  - scripts/test_timetables.py
  - app/backend/ingestion/timetable.test.ts
  - scripts/timetables.py
  - app/interfaces/itinerary.ts
  - app/backend/ingestion/timetable.ts
  - app/ui/control-center/train-journey.tsx
  - app/ui/control-center/train-panel.tsx
  - app/api/trains/[id]/route.test.ts
  - app/ui/control-center/train-panel.test.tsx
  - docs/railway-data.md
  - docs/architecture.md
ordinal: 24000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Resolve an unambiguous segment locally when a reported journey is shorter than its scheduled trip. Only support train journeys.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Trim one ordered segment with unique endpoints and a unique reported next stop inside it. Revalidate on progress.
- [x] #2 Exclude bus and mixed itineraries, including provider fallback for these services.
- [x] #3 Check the saved fleet and document coverage and limitations.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Import only confirmed rail trips, excluding active blocks involving a bus. Require rail evidence before provider fallback. Trim only one unambiguous segment whose next stop is inside. Recheck on fleet progress and validate with fixtures and the 345-report capture.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Rebuilt all seven local indexes. Of 345 reports, 296 exact and 23 trimmed rail journeys matched the saved study. 17 used simulated fallback, including 15914. Excluded six bus-only and three mixed journeys. Chromium with a mock itinerary confirmed no delay-only request, then cancellation and a new request on next-stop change.

Reviewed completed criteria and verification recorded in 205374a.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
The timetable importer keeps rail-only services and conservatively excludes any same-day block containing non-rail transport. The resolver trims only unambiguous journeys and withholds stops if it cannot verify rail service. The panel rechecks on progress. 92 tests, importer test, eight rule suites and build passed. Five existing Effect warnings. Awaiting human review.
<!-- SECTION:FINAL_SUMMARY:END -->
