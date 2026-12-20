---
id: TASK-079
title: Compose chat filters for lines services and journey endpoints
status: In Progress
assignee:
  - '@codex'
created_date: '2026-12-20T19:58:30Z'
updated_date: '2026-12-20T20:05:36Z'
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
ordinal: 79000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Compose chat filters for lines services and journey endpoints
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Support multi-select, replace, add and remove with validated local options
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Use the same typed map controls as the filter panel. Validate on a synthetic fleet and exercise the chat tool.
<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Verified independent service, line, and endpoint choices, including multi-select and removal. Pending human review.
<!-- SECTION:FINAL_SUMMARY:END -->
