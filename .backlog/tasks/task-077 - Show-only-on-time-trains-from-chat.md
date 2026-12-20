---
id: TASK-077
title: Show only on-time trains from chat
status: In Progress
assignee:
  - '@codex'
created_date: '2026-12-20T19:52:44Z'
updated_date: '2026-12-20T19:54:47Z'
labels: []
dependencies: []
modified_files:
  - app/interfaces/chat-map.ts
  - app/backend/operators/intelligence/effectful/passenger-tools.ts
  - app/backend/pipelines/answer-chat.ts
  - app/backend/runtime/railway-tools.test.ts
  - app/ui/control-center/map-commands.ts
  - app/ui/control-center/map-commands.test.ts
  - app/ui/control-center/control-center.tsx
  - README.md
  - docs/architecture.md
  - docs/railway-data.md
ordinal: 77000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Support on time and in time follow-ups using the existing delay band.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 On-time map requests include zero and early reports and exclude late and unknown trains
- [x] #2 Late and all remain independently selectable
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Extend the typed tool and map binding, verify streamed requests and actual filtering.
<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Both short follow-ups selected one of four fictional trains in Chromium with the configured model. All 25 focused tests passed. Pending human review.
<!-- SECTION:FINAL_SUMMARY:END -->
