---
id: TASK-099
title: Explain recurring patterns across all active official alerts
status: In Progress
assignee: []
created_date: '2026-12-20T20:54:51Z'
updated_date: '2026-12-20T20:58:16Z'
labels: []
dependencies: []
modified_files:
  - app/backend/operators/intelligence/pure/notice-patterns.test.ts
  - app/backend/operators/intelligence/pure/notice-patterns.ts
  - README.md
  - app/backend/operators/intelligence/effectful/insight-tools.ts
  - app/backend/pipelines/answer-chat.ts
  - app/backend/runtime/insight-tools.ts
  - app/backend/runtime/notices.ts
  - docs/railway-data.md
ordinal: 99000
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Count recurring topics and stations across all active notices with sourced examples and no unsupported time trends.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Aggregate active notice groups locally before delivering bounded evidence to the assistant.
<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
26 focused tests passed and the live chat returned grouped official notices. Pending review.
<!-- SECTION:FINAL_SUMMARY:END -->
