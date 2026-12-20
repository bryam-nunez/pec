---
id: TASK-009
title: Stream the current fleet over SSE
status: Done
assignee:
  - '@codex'
created_date: '2026-12-18T17:15:22Z'
updated_date: '2026-12-19T23:49:24Z'
labels: []
dependencies: []
modified_files:
  - app/api/fleet/route.ts
  - app/api/fleet/route.test.ts
  - docs/development.md
  - docs/architecture.md
ordinal: 9000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Operators need a shared view of the current fleet across connections. A reconnect after a restart should clear stale data.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 GET /api/fleet immediately sends null while waiting or the current snapshot including an empty fleet.
- [x] #2 Concurrent readers receive subsequent snapshots. Late readers start at the latest value without history.
- [x] #3 Disconnecting releases the subscription and leaves other readers connected.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Test the route with isolated fleet state, encode changes as SSE, verify cancellation and inspect a production HTTP response. Document the contract and leave browser and provider integration for later.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Production curl received HTTP 200 and data: null before the two-second client timeout. The route test observed a late subscriber receiving the current empty snapshot, both readers receiving a train and the second reader continuing after the first aborted.

Reviewed completed criteria and verification recorded in 2687979.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
GET /api/fleet streams current and subsequent fleet snapshots. All 33 tests, structural checks and production build passed. Vite+ reported one existing capture script warning. Browser and provider integration remain separate. Pending human review.
<!-- SECTION:FINAL_SUMMARY:END -->
