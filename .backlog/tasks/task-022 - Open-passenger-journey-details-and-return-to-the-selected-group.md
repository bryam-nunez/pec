---
id: TASK-022
title: Open passenger journey details and return to the selected group
status: Done
assignee:
  - '@codex'
created_date: '2026-12-19T15:59:11Z'
updated_date: '2026-12-19T23:49:35Z'
labels: []
dependencies: []
references:
  - app/ui/control-center/train-panel.tsx
modified_files:
  - app/ui/control-center/train-panel.test.tsx
  - app/interfaces/itinerary.ts
  - app/backend/ingestion/railway-data.ts
  - app/api/trains/[id]/route.ts
  - app/ui/control-center/train-journey.tsx
  - app/ui/control-center/train-panel.tsx
  - app/ui/control-center/control-center.stories.tsx
  - app/api/trains/[id]/route.test.ts
  - docs/architecture.md
  - docs/railway-data.md
ordinal: 22000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Selecting a train should show its journey while keeping the original group available for the return trip.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Replace the list with one train and return to surviving members with Back. Keep live details when stops are unavailable.
- [x] #2 Use the passenger service for current trains only. Distinguish stale, incomplete and unavailable stops and prevent old selections from overwriting new ones.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Test selection before editing. Replace the list with live train details and Back. Fetch stops only for a current train through the existing passenger service. Confirm endpoints, flag partial lists and stale copies, cancel on exit. Verify story and API offline.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
The initial panel test failed because the list remained visible. Chromium exercised selection, unavailable stops, simulated stale and partial responses, Back and Close in Storybook. Keyed details and abort cleanup isolate requests. The current fleet and API were tested with fixtures.

Reviewed completed criteria and verification recorded in 1ae248e. TASK-035 and TASK-040 replace the assistant list and group navigation with cluster zoom and a floating card.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
The panel follows a selected train and keeps its group for Back. The server checks fleet membership and uses the passenger service. 78 tests, eight rule suites and production build passed. Five existing Effect stability warnings remain. Local timetable lookup and live ingestion are separate work. Awaiting review.
<!-- SECTION:FINAL_SUMMARY:END -->
