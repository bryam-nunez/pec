---
id: TASK-084
title: Retrieve official Cercanías notices
status: In Progress
assignee:
  - '@codex'
created_date: '2026-12-20T20:09:55Z'
updated_date: '2026-12-20T20:21:05Z'
labels: []
dependencies: []
modified_files:
  - app/backend/operators/intelligence/effectful/insight-tools.ts
  - app/backend/operators/intelligence/pure/notices.ts
  - app/backend/operators/railway/effectful/notices.ts
  - app/backend/runtime/insight-tools.ts
  - app/backend/runtime/insights.test.ts
  - app/interfaces/notices.ts
  - README.md
  - app/backend/operators/intelligence/effectful/railway-tools.ts
  - app/backend/operators/railway/effectful/provider/implementations/http.ts
  - app/backend/operators/railway/effectful/provider/service.ts
  - app/backend/operators/railway/effectful/queue/implementations/memory.ts
  - app/backend/operators/railway/effectful/queue/service.ts
  - app/backend/pipelines/answer-chat.ts
  - app/backend/runtime/passenger-tools.ts
  - app/backend/runtime/railway-services.ts
  - app/backend/runtime/railway-tools.test.ts
  - app/backend/runtime/railway.ts
  - docs/architecture.md
  - docs/railway-data.md
ordinal: 84000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Retrieve official Cercanías notices
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Validate Renfe alerts, cache queued requests, distinguish recordings and missing data
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Implement with typed boundaries and fixtures, verify locally and document limitations.
<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Cached active Renfe notices through the shared queue with feed freshness and recording guards. Pending human review.
<!-- SECTION:FINAL_SUMMARY:END -->
