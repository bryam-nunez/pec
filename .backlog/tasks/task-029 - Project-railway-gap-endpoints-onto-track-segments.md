---
id: TASK-029
title: Project railway gap endpoints onto track segments
status: Done
assignee:
  - '@codex'
created_date: '2026-12-19T17:55:57Z'
updated_date: '2026-12-19T23:49:41Z'
labels: []
dependencies: []
modified_files:
  - app/backend/ingestion/railway-alignment.ts
  - app/backend/ingestion/railway-graph.test.ts
  - app/backend/ingestion/railway-graph.ts
  - app/backend/ingestion/railway-links.test.ts
  - app/backend/ingestion/timetable.test.ts
  - app/backend/ingestion/timetable.ts
  - docs/railway-data.md
  - app/backend/ingestion/railway-anchors.ts
  - app/backend/ingestion/railway-corridor.ts
ordinal: 29000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Resolve plausible long railway gaps while preserving uncertainty and stop constraints.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Project to segments within 80 m without creating junctions or leaking changes
- [x] #2 Use the proportional detour limit and bounded search even above 50 km
- [x] #3 Compare all saved provider and timetable gaps including Zafra, Seguers and Zaragoza
- [x] #4 Group eligible alternatives only if every pair stays within 15 m and serves the same scheduled stops in order
- [x] #5 Identical ordered timetable records for train 00192 allow the Monfragüe–Cáceres estimate without merging distinct stopping patterns
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Check regression fixtures, index segments, split candidate edges for each query, and compare offline results.

Reproduce 00192 with the captured train and provider response, check duplicate records in the daily index and verify the resulting route in the running map.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Accepted 15 m pairwise threshold. Checked all 16 eligible Zafra paths, maximum separation 11.4 m. Verified 101 points on the main estimate in MapLibre. Saved commuter gaps changed from 222 to 802 estimates across 1,213 gaps. Seguers still follows the railway. Zaragoza stays straight.

Reproduced the diagonal on 00192. Its two records agree on all 11 station codes. Deduplicating ordered lists enables two estimates without a provider stop lookup. Verified in the running browser that the main gap follows 102 points and the Mérida gap follows 33. All seven supplied sections remain unchanged. The other four gaps stay straight. Reordered stops and extra visits still fall back.

Reviewed completed criteria and verification recorded in e6604ca.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Project gap endpoints onto nearby track segments and compare every pair of eligible routes within 15 m. Resolve identical scheduled stop lists once. The saved sample now yields 8 estimates across 28 provider gaps and 802 across 1,213 commuter gaps. Of 76 previously curved commuter estimates that now stay straight, 58 had no eligible path and 18 had competing paths. Verified 126 tests, the production build, structural checks and live map for 00192. Awaiting human review.
<!-- SECTION:FINAL_SUMMARY:END -->
