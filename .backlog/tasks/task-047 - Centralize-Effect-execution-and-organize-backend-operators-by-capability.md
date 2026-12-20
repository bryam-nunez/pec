---
id: TASK-047
title: Centralize Effect execution and organize backend operators by capability
status: In Progress
assignee:
  - '@codex'
created_date: '2026-12-20T14:10:11Z'
updated_date: '2026-12-20T14:30:10Z'
labels: []
dependencies: []
ordinal: 47000
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Runtime owns Effect execution and selects a live or recorded fleet source
- [x] #2 Operators are organized by category and purity while pipelines depend only on contracts
- [x] #3 Lint rules, examples and documentation enforce boundaries without breaking fleet playback or railway behavior
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Migrate the existing backend, enforce import and execution boundaries, run checks and replay a real fleet.
<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Centralized Effect execution and dependency selection in the backend runtime. Added injected fleet and journey workflows, categorized operators and enforced imports and execution with Oxlint and ast-grep. All 189 tests and 10 structural rule suites passed. Production playback served 345 trains to two SSE subscribers and returned 1,460 stations. Live network behavior was tested with simulated streams. Awaiting human review.
<!-- SECTION:FINAL_SUMMARY:END -->
