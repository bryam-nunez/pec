---
id: TASK-051
title: Place compact filters on the map and simplify the header
status: In Progress
assignee:
  - '@codex'
created_date: '2026-12-20T15:28:10Z'
updated_date: '2026-12-20T15:30:18Z'
labels: []
dependencies: []
ordinal: 51000
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Filters open from an accessible icon at the upper left of the map on desktop and phone
- [x] #2 Map filters use direct choices while typed searches stay in Search
- [x] #3 Keyboard shortcuts, live filtering and passenger selection still work
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Check the rendered map boundary first, then verify the layout and interactions with the recorded fleet.
<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Moved Filters into the upper-left map corner. Kept typed lookup in Search. Verified 200 tests, 12 structural rule suites, production build and recorded fleet at 1280 and 390 px. Alta Velocidad showed 20 of 345 trains. Closing Filters restored train 18014. Seven existing Effect warnings remain.
<!-- SECTION:FINAL_SUMMARY:END -->
