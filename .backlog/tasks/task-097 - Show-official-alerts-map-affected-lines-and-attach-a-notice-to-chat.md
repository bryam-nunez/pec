---
id: TASK-097
title: Show official alerts, map affected lines and attach a notice to chat
status: In Progress
assignee: []
created_date: '2026-12-20T20:45:29Z'
updated_date: '2026-12-20T20:53:45Z'
labels: []
dependencies: []
modified_files:
  - app/api/notices/route.ts
  - app/backend/operators/railway/pure/notice-board.test.ts
  - app/backend/operators/railway/pure/notice-board.ts
  - app/backend/runtime/notices.ts
  - app/interfaces/notice-board.ts
  - app/ui/control-center/map-details.tsx
  - app/ui/control-center/notice-panel.tsx
  - app/ui/control-center/railway-map/notice-overlay.ts
  - app/ui/control-center/use-notices.ts
  - README.md
  - app/backend/operators/intelligence/effectful/insight-tools.ts
  - app/backend/operators/intelligence/pure/notices.ts
  - app/backend/operators/railway/pure/timetable-schema.ts
  - app/backend/pipelines/answer-chat.ts
  - app/backend/runtime/insight-tools.ts
  - app/backend/runtime/passenger-tools.ts
  - app/interfaces/chat.ts
  - app/interfaces/notices.ts
  - app/ui/control-center/chat-focus.ts
  - app/ui/control-center/control-center.tsx
  - app/ui/control-center/summary.tsx
  - app/ui/control-center/use-explorer.ts
  - app/ui/control-center/workspace.css
  - docs/railway-data.md
  - scripts/test_timetables.py
  - scripts/timetables.py
ordinal: 97000
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Footer opens a card of active Renfe notices and distinguishes missing data from zero.
- [x] #2 Expanding a notice highlights matched GTFS stations and lines and removes highlights on dismissal.
- [x] #3 Ask AI attaches a validated notice ID in this tab only.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Share the cached feed between UI and assistant, join exact GTFS IDs, verify mapping, attachments, and responsive layout.
<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Verified Renfe stop and line coverage, mobile layout and active notice attachment with Chromium. Combined duplicate entity groups. Pending review.
<!-- SECTION:FINAL_SUMMARY:END -->
