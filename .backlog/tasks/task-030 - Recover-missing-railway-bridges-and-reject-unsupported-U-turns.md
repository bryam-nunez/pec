---
id: TASK-030
title: Recover missing railway bridges and reject unsupported U-turns
status: Done
assignee:
  - '@codex'
created_date: '2026-12-19T19:30:15Z'
updated_date: '2026-12-19T23:49:42Z'
labels: []
dependencies: []
modified_files:
  - app/backend/ingestion/railway-alignment.ts
  - app/backend/ingestion/railway-anchors.ts
  - app/backend/ingestion/railway-graph.test.ts
  - app/backend/ingestion/railway-graph.ts
  - app/backend/ingestion/railway-links.test.ts
  - app/backend/ingestion/railway-links.ts
  - app/backend/ingestion/railway-path.test.ts
  - docs/development.md
  - docs/railway-data.md
  - scripts/basemap.lock.json
  - scripts/basemap.sh
  - scripts/railways.test.ts
  - scripts/railways.ts
  - app/backend/ingestion/railway-direction.ts
  - scripts/check-railway-coverage.ts
ordinal: 30000
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Resolve the Murcia gap on 01463 using locally mapped track across the bridge, with no external lookups
- [x] #2 Check entry, exit and internal turns, allowing a reversal at a matching scheduled stop
- [x] #3 Keep ordered stops, 15 m pairwise agreement, bounded searches and straight fallback on uncertainty
- [x] #4 Test missing data and compare the saved routes and live map
- [x] #5 Investigate the 19.3 km Ávila gap on 18909 and recover a railway estimate if supported by connected track
- [x] #6 Reach at least 1,201 of 1,213 saved commuter gaps without relaxing 15 m or ordered-stop checks
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Reproduce 01463 with local fixtures. Build a zoom 12 rail layer from the existing archive for gaps that lack a usable path. Test direction at joins and bends. Recheck saved routes, browser and offline map verification.

Group the 51 remaining commuter gaps by location, inspect local evidence for the 12 distinct endpoint pairs, and measure against the original sample. Verify 18909 separately.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Generate a 2.15 MB zoom 12 layer from the same local archive. Load it lazily when the overview has no eligible route. Ambiguity or budget exhaustion stays unresolved. Reject turns of 150 degrees or more without a scheduled stop within 250 m. A platform projected onto the adjoining segment can explain a reversal at the join, as in Mérida on 00192.

The 99% follow-up replaces zoom 12 with a 2.81 MB zoom 13 layer to retain the Ávila junction. Prune unsupported reversals immediately. If no eligible connection exists, retry alternative projections within 80 m. For a timetable gap with a scheduled stop, retry from mapped points up to 32 vertices and 2 km per side, retaining at least one original edge on each side. Keep the 15 m pairwise check, ordered stops, search limits and untouched provider geometry.

Reviewed completed criteria and verification recorded in 9115fff.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
The fixed offline sample reaches 1,204 of 1,213 commuter gaps (99.26%). Five R11 gaps remain ambiguous and four C3 gaps use narrow-gauge rail. The separate provider sample reaches 19 of 33. MapLibre verified 18909 with a dashed 390-point, 31.0 km link through Ávila. The saved 01463 journey retains the 23.1 km link near Murcia. Passed 138 tests, 8 structural checks, build, offline map verification and the new scripts/check-railway-coverage.ts check. Awaiting human review.
<!-- SECTION:FINAL_SUMMARY:END -->
