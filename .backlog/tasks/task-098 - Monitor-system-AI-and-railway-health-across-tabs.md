---
id: TASK-098
title: Monitor system, AI and railway health across tabs
status: In Progress
assignee: []
created_date: '2026-12-20T20:53:13Z'
updated_date: '2026-12-20T21:06:49Z'
labels: []
dependencies: []
modified_files:
  - app/api/monitoring/route.test.ts
  - app/api/monitoring/route.ts
  - app/backend/operators/monitoring/effectful/metrics/implementations/memory.ts
  - app/backend/operators/monitoring/effectful/metrics/service.ts
  - app/backend/runtime/monitoring.test.ts
  - app/backend/runtime/monitoring.ts
  - app/interfaces/monitoring.ts
  - app/monitoring/page.tsx
  - README.md
  - app/api/chat/route.ts
  - app/api/fleet/route.ts
  - app/api/model/route.ts
  - app/api/notices/route.ts
  - app/api/stations/route.ts
  - app/api/trains/[id]/route.ts
  - app/backend/runtime/chat.ts
  - app/backend/runtime/fleet.ts
  - app/backend/runtime/notices.ts
  - app/ui/control-center/network-header.tsx
ordinal: 98000
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Header opens a separate monitoring overview with 1h 6h and 24h ranges and 30 second refresh.
- [x] #2 Aggregate requests, latency, errors, model usage and network health in memory without retaining conversations.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Instrument application boundaries, keep bounded minute buckets, verify retention, totals and dashboard rendering.
<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Verified dashboard ranges on desktop and mobile, live model usage and bounded storage tests. Pending review.
<!-- SECTION:FINAL_SUMMARY:END -->
