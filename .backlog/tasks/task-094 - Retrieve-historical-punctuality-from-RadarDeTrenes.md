---
id: TASK-094
title: Retrieve historical punctuality from RadarDeTrenes
status: In Progress
assignee: []
created_date: '2026-12-20T20:28:11Z'
updated_date: '2026-12-20T20:33:10Z'
labels: []
dependencies: []
modified_files:
  - app/interfaces/punctuality.ts
  - README.md
  - app/backend/operators/intelligence/effectful/insight-tools.ts
  - app/backend/operators/railway/effectful/notices.ts
  - app/backend/operators/railway/effectful/provider/implementations/http.ts
  - app/backend/operators/railway/effectful/provider/service.ts
  - app/backend/operators/railway/effectful/queue/implementations/memory.ts
  - app/backend/pipelines/answer-chat.ts
  - app/backend/runtime/insight-tools.ts
  - app/backend/runtime/insights.test.ts
  - app/backend/runtime/railway.ts
  - docs/railway-data.md
ordinal: 94000
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Use queued cached historical statistics for supported scopes and explain the rolling window and unsupported scopes.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Check documented endpoints and verify with provider examples and isolated tests.
<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Verified the cached Renfe 30-day report in Chromium. Exposed 7, 30 and 90 completed days. Pending human review.
<!-- SECTION:FINAL_SUMMARY:END -->
