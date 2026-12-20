---
id: TASK-053
title: Open station cards from Train stops beside the map filter button
status: In Progress
assignee:
  - '@codex'
created_date: '2026-12-20T15:59:50Z'
updated_date: '2026-12-20T16:03:55Z'
labels: []
dependencies: []
ordinal: 53000
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Only the assistant occupies the panel and phone drawer
- [x] #2 Filters open beside the icon with a fuzzy station lookup replacing journey fields
- [x] #3 Enter or clicking a match opens the station board without changing active filters
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Check panel markup, reuse local ranking and station commands, then verify both viewport sizes against the recorded fleet.
<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
The panel and phone drawer now belong to AI. Verified that Filters opens beside its trigger and chamartn opens station 17000 with Enter on desktop and click at 390px while retaining the service filter and draft. 209 tests, 12 structural rule suites and the production build passed. Seven existing Effect warnings remain.
<!-- SECTION:FINAL_SUMMARY:END -->
