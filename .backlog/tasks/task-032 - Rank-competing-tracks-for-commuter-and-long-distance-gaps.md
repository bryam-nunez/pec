---
id: TASK-032
title: Rank competing tracks for commuter and long-distance gaps
status: Done
assignee:
  - '@codex'
created_date: '2026-12-19T21:16:56Z'
updated_date: '2026-12-19T23:49:43Z'
labels: []
dependencies: []
references:
  - app/backend/ingestion/railway-corridor.ts
modified_files:
  - app/backend/ingestion/railway-corridor.ts
  - app/backend/ingestion/railway-graph.ts
  - app/backend/ingestion/railway-graph.test.ts
  - docs/railway-data.md
  - scripts/check-railway-coverage.ts
  - scripts/check-long-distance.ts
ordinal: 32000
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Choose a clearly supported path even when alternatives diverge more than 15 m
- [x] #2 Keep distinct near ties unresolved and preserve ordered stops and direction checks
- [x] #3 Compare both offline samples for gained, changed and lost links
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Score eligible candidates first and use geometry only to distinguish close contenders. Compare actual route arrays before and after.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Reviewed completed criteria and verification recorded in bdbcbf4.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Rank both samples first. Compare only near ties within 5 m of score for corridor agreement. Five commuter and 15 long-distance gains, no losses. One changed geometry on 02164. Offline checks passed with 1209/1213 and 102/135. All 150 tests passed.
<!-- SECTION:FINAL_SUMMARY:END -->
