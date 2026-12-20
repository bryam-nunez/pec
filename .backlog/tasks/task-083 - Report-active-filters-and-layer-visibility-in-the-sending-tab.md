---
id: TASK-083
title: Report active filters and layer visibility in the sending tab
status: In Progress
assignee:
  - '@codex'
created_date: '2026-12-20T20:01:11Z'
updated_date: '2026-12-20T20:05:42Z'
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
ordinal: 83000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Report active filters and layer visibility in the sending tab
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
Verified active choices and layers in the sending tab. Visible replies can enter later history. Pending human review.
<!-- SECTION:FINAL_SUMMARY:END -->
