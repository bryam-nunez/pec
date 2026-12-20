---
id: TASK-088
title: Select trains through assistant chat
status: In Progress
assignee:
  - '@codex'
created_date: '2026-12-20T20:10:03Z'
updated_date: '2026-12-20T20:21:10Z'
labels: []
dependencies: []
modified_files:
  - app/backend/operators/intelligence/effectful/insight-tools.ts
  - app/backend/runtime/insight-tools.ts
  - app/backend/runtime/insights.test.ts
  - app/ui/control-center/nearby.test.ts
  - app/ui/control-center/select-public-train.ts
  - README.md
  - app/backend/operators/intelligence/effectful/railway-tools.ts
  - app/backend/pipelines/answer-chat.ts
  - app/backend/runtime/passenger-tools.ts
  - app/backend/runtime/railway-tools.test.ts
  - app/interfaces/chat-map.ts
  - app/ui/control-center/change-map.ts
  - docs/architecture.md
  - docs/railway-data.md
ordinal: 88000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Select trains through assistant chat
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Resolve exact train numbers in the current tab and handle duplicates safely
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Implement with typed boundaries and fixtures, verify locally and document limitations.
<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Selected unique public train numbers in the requesting tab. Pending human review.
<!-- SECTION:FINAL_SUMMARY:END -->
