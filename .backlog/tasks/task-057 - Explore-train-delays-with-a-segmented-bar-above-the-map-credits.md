---
id: TASK-057
title: Explore train delays with a segmented bar above the map credits
status: In Progress
assignee:
  - '@codex'
created_date: '2026-12-20T17:04:52Z'
updated_date: '2026-12-20T17:10:30Z'
labels: []
dependencies: []
ordinal: 57000
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Six colored segments show live counts and delay ranges on hover and focus
- [x] #2 Each segment toggles its existing Delay filter without removing other choices
- [x] #3 An individual train preview highlights its segment and the bar stays clear of map controls
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Check delay totals and filter behavior, replace the ring and verify the production map on desktop and phone.
<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Replaced the ring with six delay filters above the map credits. Counts preserve other criteria. Verified keyboard focus, combined filters, reset, train preview and layout at 1280 and 320 px with 345 recorded trains. Production build, 210 tests and 12 structural rule suites passed. Vite+ reported seven existing Effect warnings.
<!-- SECTION:FINAL_SUMMARY:END -->
