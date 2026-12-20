---
id: TASK-043
title: Explore the passenger network and draft contextual questions
status: In Progress
assignee:
  - '@codex'
created_date: '2026-12-19T23:42:22Z'
updated_date: '2026-12-20T00:01:10Z'
labels: []
dependencies: []
ordinal: 43000
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Search, filter, inspect delay rings and navigate with the keyboard
- [x] #2 Navigate between trains and stations and see live progress
- [x] #3 Draft questions with removable train and station context on desktop and phone
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Integrate map controls, boards and the assistant preview and exercise both layouts.
<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Added local search, filters, delay rings, journey progress, station navigation and editable assistant drafts. Sending remains disabled. Chromium checked keyboard search, filters, Home, Escape, station and train context, the resizable phone card and draft retention. Production playback opened a live C4b service and its stops from Chamartín arrivals. All 177 tests passed. Production build and structural checks passed with the existing Effect warnings and a large map bundle.
<!-- SECTION:FINAL_SUMMARY:END -->
