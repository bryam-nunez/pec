---
id: TASK-018
title: Verify passenger journeys across both Renfe timetables
status: Done
assignee:
  - '@codex'
created_date: '2026-12-19T14:42:04Z'
updated_date: '2026-12-19T23:49:32Z'
labels: []
dependencies: []
type: spike
ordinal: 18000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
A passenger selecting a train needs its origin-to-destination journey. Establish what our feed and local timetables can support across service types before building the feature.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Compare a single all-train SSE event against both timetables by service class. Distinguish exact matches, possible alternatives and missing data.
- [x] #2 Check ordered stops, endpoint agreement and usable geometry separately, including journeys with more than one trip record.
- [x] #3 Document sources, examples, repeatable checks, refresh needs and safe behavior for missing or ambiguous routes. Leave the app unchanged.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Inspect the raw SSE event and data discarded by the recorder. Compare active Renfe schedules by service date, train identifiers and endpoints. Sample route responses where useful, record the evidence and propose a passenger-facing fallback for review.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
A raw 19 December fleet event had 231 commuter reports with tripId and 114 other reports without it. Both Renfe schedules were filtered for the service date. Checked endpoints, stop order, split trips and alignment to shapes. Probed 19 targeted routes and 5 stop lists. The local, Git-ignored sample in recordings/journey-study-20261219 reproduces the table in docs/passenger-journeys.md offline.

Reviewed completed criteria and verification recorded in 6f25297.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
302 of 345 provider IDs matched a single scheduled trip at both ends. The second timetable has no track geometry. The study describes safe fallbacks and the limits of matching and drawing journeys. Reproduced all 345 rows and cross-checked the table. All 52 tests and 8 rule suites passed. Vite+ reported the existing Sse.makeParser warning. No application changes. Awaiting human review.
<!-- SECTION:FINAL_SUMMARY:END -->
