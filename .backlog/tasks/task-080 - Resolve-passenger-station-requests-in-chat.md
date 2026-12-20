---
id: TASK-080
title: Resolve passenger station requests in chat
status: In Progress
assignee:
  - '@codex'
created_date: '2026-12-20T19:58:32Z'
updated_date: '2026-12-20T20:05:37Z'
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
ordinal: 80000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Resolve passenger station requests in chat
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Open station cards or filter stops by code or unique name without guessing
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Use the same typed map controls as the filter panel. Validate on a synthetic fleet and exercise the chat tool.
<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Verified station card selection by code, stop filtering by name and ambiguous input without partial changes. Pending human review.
<!-- SECTION:FINAL_SUMMARY:END -->
