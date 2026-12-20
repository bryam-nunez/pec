---
id: TASK-028
title: Retain valid railway sections on sparse timetable shapes
status: Done
assignee:
  - '@codex'
created_date: '2026-12-19T17:44:36Z'
updated_date: '2026-12-19T23:49:40Z'
labels: []
dependencies: []
modified_files:
  - app/backend/ingestion/railway-graph.test.ts
  - app/backend/ingestion/railway-graph.ts
  - app/backend/ingestion/railway-links.ts
  - app/backend/ingestion/railway-path.test.ts
  - app/backend/ingestion/railway-path.ts
  - docs/architecture.md
  - docs/railway-data.md
  - app/backend/ingestion/railway-alignment.ts
  - app/backend/ingestion/timetable-path.ts
ordinal: 28000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Show a scheduled route when a station lies between distant shape vertices, keeping uncertain links dashed.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Project stations onto segments in travel order and clip the journey at its endpoints
- [x] #2 Retain dense sections, run the shared constrained graph search on internal gaps and preserve uncertain dashed links
- [x] #3 Verify Zaragoza Miraflores to Casetas and regressions for reversed, missing and incomplete shapes
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Exercise a sparse rail trip, extract segment alignment and gap recovery, measure all matching Zaragoza trips, and document fallback behavior.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Checked all 20 matching Zaragoza trips against the December 19 timetable using synthetic fleet reports. Each returned two solid runs and a straight estimate with zero provider calls. Verified MapLibre selection and the six-stop panel. Confirmed 189 of 231 commuter reports now have usable local geometry including 85 with graph estimates.

Reviewed completed criteria and verification recorded in 6a42f6f.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Project stops onto segments, retain dense timetable sections and constrain estimated links with scheduled stops. Preserve the provider fallback for unusable shapes. Awaiting human review.
<!-- SECTION:FINAL_SUMMARY:END -->
