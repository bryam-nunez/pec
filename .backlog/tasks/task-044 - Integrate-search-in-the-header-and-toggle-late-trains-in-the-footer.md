---
id: TASK-044
title: Integrate search in the header and toggle late trains in the footer
status: In Progress
assignee:
  - '@codex'
created_date: '2026-12-20T00:14:40Z'
updated_date: '2026-12-20T08:40:24Z'
labels: []
dependencies: []
ordinal: 44000
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Search and Filters stay in the header on desktop and phones
- [x] #2 One removable footer toggle preserves advanced filters without adding delay chips
- [x] #3 Active filter chips and Clear all live inside the footer without resizing the map
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Move the existing toolbar, separate the late toggle from delay ranges and verify both layouts.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Keep search in the header and put removable advanced filters in the network footer with the existing late toggle.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Integrated search and filters into the header. The footer now toggles late trains independently of advanced delay ranges. Verified at 320, 390, 768 and 1280 pixels in Chromium using 345 reported trains. Keyboard search opened Chamartín. All 179 tests, vp check and ast-grep scan passed with five existing Effect warnings.

Moved active filters into the footer. Chromium confirmed unchanged header, map and footer heights when applying Alvia and toggling Running late at all four widths. All 180 tests passed.
<!-- SECTION:FINAL_SUMMARY:END -->
