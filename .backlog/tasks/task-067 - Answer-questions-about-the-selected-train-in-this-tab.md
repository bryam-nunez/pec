---
id: TASK-067
title: Answer questions about the selected train in this tab
status: In Progress
assignee:
  - '@codex'
created_date: '2026-12-20T19:22:33Z'
updated_date: '2026-12-20T19:30:46Z'
labels: []
dependencies: []
references:
  - app/backend/runtime/railway-tools.ts
  - app/ui/control-center/assistant.tsx
modified_files:
  - app/backend/runtime/railway-tools.test.ts
  - app/backend/runtime/railway-tools.ts
  - app/backend/runtime/chat.ts
  - app/backend/operators/intelligence/pure/selection.ts
  - app/backend/operators/intelligence/effectful/railway-tools.ts
  - app/backend/pipelines/answer-chat.ts
  - app/interfaces/chat.ts
  - app/ui/control-center/assistant.tsx
  - app/ui/control-center/use-chat.ts
  - app/ui/control-center/chat-focus.ts
  - README.md
  - docs/architecture.md
  - docs/development.md
  - docs/railway-data.md
ordinal: 67000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Resolve the current train by its attached selection, even if a different train shares its display number. Keep the fleet authoritative when stop details are missing.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Only the visible train chip supplies an ID and only for that request
- [x] #2 Use the chat journey service, preserving live facts when enrichment is absent
- [x] #3 Missing and expired selections cannot silently target a different train
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Exercise a selected train lookup with simulated model calls, bind selection per request, and verify isolation and removed chips.
<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Bind the visible train to this request only. Tested matching numbers, missing selections, expired trains and partial evidence. Gemma reported the recorded 17-minute delay. Pending human review.
<!-- SECTION:FINAL_SUMMARY:END -->
