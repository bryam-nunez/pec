---
id: TASK-101
title: Share official alerts across live tabs and AI using SSE
status: In Progress
assignee: []
created_date: '2026-12-20T21:07:14Z'
updated_date: '2026-12-20T21:19:52Z'
labels: []
dependencies: []
modified_files:
  - app/backend/operators/railway/effectful/alert-clock/implementations/live.ts
  - app/backend/operators/railway/effectful/alert-clock/service.ts
  - app/backend/runtime/notice-stream.test.ts
  - app/backend/runtime/notice-stream.ts
  - app/ui/control-center/subscribe.ts
  - app/backend/runtime/notices.ts
  - app/interfaces/monitoring.ts
  - app/monitoring/page.tsx
  - app/ui/control-center/live-control-center.test.ts
  - app/ui/control-center/live-control-center.tsx
  - app/ui/control-center/use-notices.ts
  - docs/railway-data.md
ordinal: 101000
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 One on-demand queued refresh feeds live tabs through SSE and AI tools through memory, with backoff, monitoring and freshness checks.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Use Effect Stream.share with latest replay, interruption on last consumer, and browser reconnection.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Renfe alerts.json and alerts.pb and RadarDeTrenes network alerts returned finite snapshots when asked for SSE. RadarDeTrenes documents fleet SSE, Trenalia documents JSON alert routes. Awaiting the upstream subscription URL.

User approved server-side polling of Renfe every 30 seconds with SSE fan-out.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Verified two live tabs across refreshes and tested shared reads, last-consumer shutdown, retries and expiry. Pending review.
<!-- SECTION:FINAL_SUMMARY:END -->
