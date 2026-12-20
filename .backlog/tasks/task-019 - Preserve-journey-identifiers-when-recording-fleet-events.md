---
id: TASK-019
title: Preserve journey identifiers when recording fleet events
status: Done
assignee:
  - '@codex'
created_date: '2026-12-19T14:54:48Z'
updated_date: '2026-12-19T23:49:33Z'
labels: []
dependencies: []
ordinal: 19000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Passenger route lookup needs the service type, trip ID when available, and station information already sent in each fleet event. Retaining them avoids unnecessary provider lookups.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Recording a mixed fleet retains the service type, available trip identifier, origin, destination and next stop without inventing fields or losing leading zeros.
- [x] #2 Earlier recordings and reports without a trip ID remain readable. The stored journey fields survive the existing snapshot validation and replay.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Exercise a commuter and a long-distance report through the recorder. Expand the shared schema, verify the saved all-train event and older recordings offline, and document the new fields.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Observed all four new cases fail against the original schema. The capture and replay check now retains available fields across 345 reports, including 231 trip IDs. The older 81-frame and 16-frame recordings replayed without any change.

Reviewed completed criteria and verification recorded in 6f25297.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
The shared train schema carries optional timetable identifiers and station codes and names through the recorder and replay. No new API calls. All 56 tests and 8 rule suites passed. Vite+ reported the existing Sse.makeParser warning. Ready for review.
<!-- SECTION:FINAL_SUMMARY:END -->
