---
id: TASK-021
title: Share cached journeys with bounded stale fallback
status: Done
assignee:
  - '@codex'
created_date: '2026-12-19T15:44:35Z'
updated_date: '2026-12-19T23:49:35Z'
labels: []
dependencies: []
references:
  - app/backend/ingestion/railway-data.ts
modified_files:
  - app/backend/ingestion/railway-cache.test.ts
  - app/backend/ingestion/railway-cache.ts
  - app/backend/ingestion/railway-data.ts
  - app/backend/ingestion/railway-provider.test.ts
  - docs/railway-data.md
ordinal: 21000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Repeated requests waste provider quota. During outages, callers need to know how old the last available itinerary is.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Share bounded route and stop caches across passenger and chat with independent freshness limits.
- [x] #2 Refresh expired entries through the queue and label fallback age on temporary failure. Reject expired, missing or invalid data.
- [x] #3 Verify and document freshness, fallback and recovery with simulated time.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Exercise timed lookups with TestClock. Share validated results per endpoint and train within a Madrid calendar day. Keep refreshes in the existing queue, expose age and stale status, and verify limits and recovery.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Four initial tests failed before implementation. A bounded Map stores completed responses so the queue retains passenger priority and cancellation for overlapping refreshes. The simulated clock covers recovery, age at failure, eviction, Madrid midnight, null itineraries and definitive errors.

Reviewed completed criteria and verification recorded in fc440f4.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Added shared route and stop caches with ageMs and stale metadata. All 75 tests and eight structural rule suites passed. Vite+ reported five existing unstable Effect API warnings. The local cutoffs are defaults awaiting review. Consumers still need to display stale age.
<!-- SECTION:FINAL_SUMMARY:END -->
