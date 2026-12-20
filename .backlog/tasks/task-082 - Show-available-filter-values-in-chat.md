---
id: TASK-082
title: Show available filter values in chat
status: In Progress
assignee:
  - '@codex'
created_date: '2026-12-20T20:01:10Z'
updated_date: '2026-12-20T20:05:40Z'
labels: []
dependencies: []
modified_files:
  - app/interfaces/chat-map.ts
  - app/ui/control-center/chat-filters.ts
  - app/ui/control-center/chat-station.ts
  - app/ui/control-center/change-map.ts
  - app/backend/operators/intelligence/effectful/passenger-tools.ts
  - app/backend/pipelines/answer-chat.ts
  - app/backend/runtime/passenger-tools.ts
  - app/ui/control-center/map-commands.ts
  - app/ui/control-center/assistant.tsx
  - app/ui/control-center/read-answer.ts
  - app/ui/control-center/read-answer.test.ts
  - app/ui/control-center/use-chat.ts
  - app/ui/control-center/use-explorer.ts
  - app/ui/control-center/inspect-map.ts
  - app/ui/control-center/chat-map.test.ts
  - app/backend/runtime/railway-tools.test.ts
  - README.md
  - docs/architecture.md
  - docs/railway-data.md
ordinal: 82000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Show available filter values in chat
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Read the current tab without changing the map or sending its catalog to the provider
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Resolve the request in the browser after the answer completes and test that no filters are changed.
<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Local choice lists are bounded to 30 examples. Verified line options without changing filters. Pending human review.
<!-- SECTION:FINAL_SUMMARY:END -->
