---
id: TASK-092
title: Rank live trains by distance from a place
status: In Progress
assignee: []
created_date: '2026-12-20T20:26:14Z'
updated_date: '2026-12-20T20:33:07Z'
labels: []
dependencies: []
modified_files:
  - README.md
  - app/backend/operators/intelligence/effectful/insight-tools.ts
  - app/backend/pipelines/answer-chat.ts
  - app/backend/runtime/insight-tools.ts
  - app/interfaces/chat-map.ts
  - app/ui/control-center/change-map.ts
  - app/ui/control-center/nearby.test.ts
  - app/ui/control-center/nearby.ts
  - docs/railway-data.md
ordinal: 92000
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Find the furthest train across the whole fleet without applying a radius filter.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Use local station coordinates and great-circle distances, then test against a filtered fleet.
<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Ranked all current positions independently of radius filters. Verified a hidden winner in Chromium. Pending human review.
<!-- SECTION:FINAL_SUMMARY:END -->
