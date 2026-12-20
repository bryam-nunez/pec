---
id: TASK-055
title: Show when AI is unconfigured and disable chat controls
status: In Progress
assignee:
  - '@codex'
created_date: '2026-12-20T16:27:00Z'
updated_date: '2026-12-20T16:29:36Z'
labels: []
dependencies: []
ordinal: 55000
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Missing configuration shows a message and leaves model settings accessible
- [x] #2 Draft controls track the selected server or tab configuration and retain the draft
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Check initial disabled markup and verify missing, configured and cleared settings in the browser.
<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Browser checks with simulated settings verified retry, missing configuration, server and tab configuration, mobile token clearing and draft preservation. No model requests were made. Production build, 209 tests and 12 structural rule suites passed with seven existing Effect warnings.
<!-- SECTION:FINAL_SUMMARY:END -->
