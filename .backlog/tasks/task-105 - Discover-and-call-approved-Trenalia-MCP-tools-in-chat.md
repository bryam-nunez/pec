---
id: TASK-105
title: Discover and call approved Trenalia MCP tools in chat
status: In Progress
assignee: []
created_date: '2026-12-20T22:01:19Z'
updated_date: '2026-12-20T22:14:42Z'
labels: []
dependencies: []
modified_files:
  - app/backend/operators/intelligence/effectful/trenalia-tools.ts
  - app/backend/operators/railway/effectful/provider/implementations/trenalia.ts
  - app/backend/operators/railway/effectful/trenalia.ts
  - app/backend/operators/railway/pure/trenalia-result.ts
  - app/backend/operators/railway/pure/trenalia.ts
  - app/backend/runtime/trenalia.test.ts
  - app/backend/runtime/trenalia.ts
  - app/interfaces/trenalia.ts
  - README.md
  - app/backend/operators/intelligence/effectful/passenger-tools.ts
  - app/backend/operators/intelligence/effectful/railway-tools.ts
  - app/backend/operators/railway/effectful/notices.ts
  - app/backend/operators/railway/effectful/provider/implementations/http.ts
  - app/backend/operators/railway/effectful/provider/service.ts
  - app/backend/operators/railway/effectful/queue/implementations/memory.ts
  - app/backend/operators/railway/effectful/railway-provider.test.ts
  - app/backend/pipelines/answer-chat.ts
  - app/backend/runtime/railway-tools.test.ts
  - app/backend/runtime/railway-tools.ts
  - app/backend/runtime/railway.ts
  - app/ui/monitoring/health.tsx
  - docs/architecture.md
  - docs/development.md
  - docs/railway-data.md
ordinal: 105000
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Discover relevant tools without loading all descriptions, validate and route read-only calls to the single approved MCP endpoint through PEC queue/cache, cite results and label estimates.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Check Trenalia catalog and protocol, integrate bounded discovery and execution, verify with simulated and live calls.
<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Verified discovery, call validation, source attribution and cache sharing. Live chat exercised collision alerts, weather risks and seven-day incident impact. Pending review.
<!-- SECTION:FINAL_SUMMARY:END -->
