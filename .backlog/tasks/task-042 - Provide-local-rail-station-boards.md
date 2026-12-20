---
id: TASK-042
title: Provide local rail station boards
status: In Progress
assignee:
  - '@codex'
created_date: '2026-12-19T23:42:21Z'
updated_date: '2026-12-20T00:01:09Z'
labels: []
dependencies: []
ordinal: 42000
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Expose daily stations and scheduled arrival and departure times
- [x] #2 Keep rail-only safeguards and tolerate missing timetables
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Extend local indexes and expose daily read-only station data.
<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Compiled rail call times and added local catalog and station board reads. Compared seven regenerated indexes with their originals and verified all pre-existing fields matched. Both importer tests passed. Checked legacy indexes and ambiguous live links in TypeScript. Boards cover one service day and require periodic manual index refresh.
<!-- SECTION:FINAL_SUMMARY:END -->
