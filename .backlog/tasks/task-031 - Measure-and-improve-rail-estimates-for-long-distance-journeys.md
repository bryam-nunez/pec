---
id: TASK-031
title: Measure and improve rail estimates for long-distance journeys
status: Done
assignee:
  - '@codex'
created_date: '2026-12-19T21:05:44Z'
updated_date: '2026-12-19T23:49:43Z'
labels: []
dependencies: []
references:
  - app/backend/ingestion/railway-links.ts
modified_files:
  - app/backend/ingestion/railway-links.ts
  - app/backend/ingestion/railway-links.test.ts
  - app/backend/ingestion/railway-data.ts
  - app/backend/ingestion/railway-data.test.ts
  - scripts/check-long-distance.ts
  - scripts/railways.ts
  - scripts/basemap.sh
  - scripts/basemap.lock.json
  - docs/development.md
  - docs/railway-data.md
ordinal: 31000
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Report long-distance coverage separately on a fixed offline sample including missing routes
- [x] #2 Recover supported links without losing previously resolved gaps or relaxing stop order or the corridor limit
- [x] #3 Verify against both samples and document limitations
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Measure baseline, classify unresolved gaps, test and verify the highest-impact correction.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Reviewed completed criteria and verification recorded in 9115fff.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
The 108-report sample produced 86 provider responses and 83 matched paths. Internal gap coverage rose from 70 to 87 of 135 with all original links retained. Northern narrow gauge stays separate. The commuter check remains 1204/1213. See docs/railway-data.md for the local data requirements and remaining gaps.
<!-- SECTION:FINAL_SUMMARY:END -->
