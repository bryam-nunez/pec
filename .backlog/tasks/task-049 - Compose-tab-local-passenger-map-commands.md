---
id: TASK-049
title: Compose tab-local passenger map commands
status: In Progress
assignee:
  - '@codex'
created_date: '2026-12-20T14:59:18Z'
updated_date: '2026-12-20T15:04:33Z'
labels: []
dependencies: []
ordinal: 49000
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Ordered filter, station focus and train selection commands operate on current data
- [x] #2 Search, filters and reset use the same validated interface with no cross-tab state
- [x] #3 Reject invalid batches without partial map changes and verify existing behavior
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Test the ordered batch, wire it into useExplorer, document and verify.
<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Added validated command batches for the active tab. Search can explicitly clear a conflicting filter before selecting a train. Verified 199 tests, 12 rule suites, production build and browser replay with 345 trains, filtering, train selection, station search and reset. Browser journey enrichment requests were blocked. Follow up on fuzzy station results outranking exact train numbers in the search increment.
<!-- SECTION:FINAL_SUMMARY:END -->
