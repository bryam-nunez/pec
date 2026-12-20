---
id: TASK-033
title: Recover long-distance links using route evidence and check map detail
status: Done
assignee:
  - '@codex'
created_date: '2026-12-19T21:24:15Z'
updated_date: '2026-12-19T23:49:44Z'
labels: []
dependencies: []
references:
  - app/backend/ingestion/railway-links.ts
modified_files:
  - app/backend/ingestion/railway-direction.ts
  - app/backend/ingestion/railway-links.ts
  - app/backend/ingestion/railway-links.test.ts
  - scripts/basemap.sh
  - scripts/basemap.lock.json
  - scripts/railways.ts
  - scripts/railways.test.ts
  - scripts/check-long-distance.ts
  - docs/development.md
  - docs/railway-data.md
ordinal: 33000
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Confirm complete stop sequences for geometry without changing passenger itineraries
- [x] #2 Distinguish provider backtracking noise from real reversals
- [x] #3 Evaluate higher zoom tracks and compare both offline samples for losses
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Test exact matches, then investigate direction failures and trial local detailed tiles separately.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Reviewed completed criteria and verification recorded in bdbcbf4.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Exact long-distance stop sequences recovered six estimates, short retraced tails six more, and finer mainline tiles three. The sample reached 117/135 with 70/83 matched journeys free of internal gaps needing a straight fallback. All previously resolved long-distance and commuter links remained unchanged. Map hashes verified. Rebuild the additional local layer on other checkouts.
<!-- SECTION:FINAL_SUMMARY:END -->
