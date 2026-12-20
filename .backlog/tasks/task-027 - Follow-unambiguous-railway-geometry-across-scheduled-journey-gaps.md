---
id: TASK-027
title: Follow unambiguous railway geometry across scheduled journey gaps
status: Done
assignee:
  - '@codex'
created_date: '2026-12-19T17:31:49Z'
updated_date: '2026-12-19T23:49:39Z'
labels: []
dependencies: []
modified_files:
  - app/backend/ingestion/railway-path.ts
  - app/interfaces/rail-path.ts
  - app/ui/control-center/railway-map/track-features.test.ts
  - app/ui/control-center/railway-map/track-features.ts
  - docs/architecture.md
  - docs/railway-data.md
  - scripts/test_timetables.py
  - scripts/timetables.py
  - app/backend/ingestion/railway-graph.test.ts
  - app/backend/ingestion/railway-graph.ts
  - app/backend/ingestion/railway-links.test.ts
  - app/backend/ingestion/railway-links.ts
ordinal: 27000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Use the existing rail map to improve dashed connections without inventing confirmed track.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Accept only a unique plausible local path consistent with scheduled stops in order
- [x] #2 Keep estimated geometry dashed and retain straight links when uncertain or missing map data
- [x] #3 Measure saved gaps and check the Seguers to Calaf bend
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Test uniqueness and stop order. Build a reusable graph from the local overview. Enrich only partial provider paths with scheduled matches and verify the examples.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Rebuilt local December 19–25 indexes. Checked the matching 15627 service with a synthetic selection and the provider response. MapLibre rendered one 59-point dashed estimate. All 18 gaps in the older eight partial journeys retained straight estimates.

Reviewed completed criteria and verification recorded in 1dd2e00.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Use an in-memory railway graph and ordered GTFS stops to identify unique plausible links. Preserve uncertainty and the existing fallback. Awaiting human review.
<!-- SECTION:FINAL_SUMMARY:END -->
