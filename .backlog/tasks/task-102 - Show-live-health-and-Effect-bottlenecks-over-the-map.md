---
id: TASK-102
title: Show live health and Effect bottlenecks over the map
status: In Progress
assignee: []
created_date: '2026-12-20T21:19:00Z'
updated_date: '2026-12-20T21:26:11Z'
labels: []
dependencies: []
modified_files:
  - app/backend/operators/railway/effectful/operations.ts
  - app/backend/runtime/operations.test.ts
  - app/ui/monitoring/health.tsx
  - app/ui/monitoring/overview.tsx
  - app/ui/monitoring/pane.tsx
  - README.md
  - app/api/monitoring/route.test.ts
  - app/api/monitoring/route.ts
  - app/backend/operators/monitoring/effectful/metrics/implementations/memory.ts
  - app/backend/operators/railway/effectful/cache/implementations/memory.ts
  - app/backend/operators/railway/effectful/queue/implementations/memory.ts
  - app/backend/runtime/monitoring.ts
  - app/interfaces/monitoring.ts
  - app/monitoring/page.tsx
  - app/ui/control-center/control-center.tsx
  - app/ui/control-center/network-header.tsx
  - app/ui/control-center/use-explorer.ts
ordinal: 102000
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Open monitoring inside the map with live health and Effect queue, provider and cache metrics above charts, preserving the standalone view.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Measure operational bottlenecks using Effect Metric and reuse the responsive monitoring dashboard.
<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Verified Effect measurements, cache reuse, schema and the map panel with desktop and mobile layouts. Pending review.
<!-- SECTION:FINAL_SUMMARY:END -->
