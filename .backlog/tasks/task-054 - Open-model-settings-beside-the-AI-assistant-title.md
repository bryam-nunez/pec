---
id: TASK-054
title: Open model settings beside the AI assistant title
status: In Progress
assignee:
  - '@codex'
created_date: '2026-12-20T16:13:51Z'
updated_date: '2026-12-20T16:20:44Z'
labels: []
dependencies: []
ordinal: 54000
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The assistant header has a model settings button on desktop and phone
- [x] #2 Closing and reopening settings preserves the draft and tab configuration
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Check the header markup and verify the settings dialog in the browser.
<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Verified the header gear and native settings dialog at 1280 and 390 px with dummy settings. Escape leaves the drawer open and preserves draft and tab credentials. Production build, 209 tests and 12 structural rule suites passed with seven existing Effect warnings.
<!-- SECTION:FINAL_SUMMARY:END -->
