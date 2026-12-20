---
id: TASK-045
title: Filter the passenger map live from a floating panel
status: In Progress
assignee:
  - '@codex'
created_date: '2026-12-20T08:58:54Z'
updated_date: '2026-12-20T09:06:14Z'
labels: []
dependencies: []
ordinal: 45000
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Live changes update the map, footer and removable filters without confirmation
- [x] #2 Station filters highlight chosen stations and use live or verified local rail evidence
- [x] #3 Searchable sections and map visibility work on desktop and a mobile sheet
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Reuse the map card, station boards and footer. Verify filtering against a recording and cover ambiguous matches.
<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Added live filters, station highlights, local timetable matching and layer controls. Verified in Chromium with a 345-train replay at desktop and phone widths, including chip removal, Reset, Done, Escape and Home. All 181 tests passed. Vite+ reported five existing unstable Effect API warnings. Structural scan passed.
<!-- SECTION:FINAL_SUMMARY:END -->
