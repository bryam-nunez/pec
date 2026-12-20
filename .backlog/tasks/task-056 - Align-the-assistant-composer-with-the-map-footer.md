---
id: TASK-056
title: Align the assistant composer with the map footer
status: In Progress
assignee:
  - '@codex'
created_date: '2026-12-20T16:50:13Z'
updated_date: '2026-12-20T16:53:00Z'
labels: []
dependencies: []
ordinal: 56000
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The single-line input aligns with the map footer top edge without a divider
- [x] #2 Context chips sit above the field and the warning and active model below it
- [x] #3 Only the send arrow appears in the field and longer drafts grow upward
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Check rendered markup and measure the production layout with and without a selection.
<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Measured a zero-pixel top edge offset at 768, 1024, 1280 and 1440 px. Verified an 8 px gap above the field for Madrid-Chamartín, upward multiline growth and the 390 px drawer with recorded trains and simulated settings. Production build, 209 tests and 12 structural rule suites passed. Seven existing Effect warnings remain.
<!-- SECTION:FINAL_SUMMARY:END -->
