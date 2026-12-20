---
id: TASK-068
title: Show trains reporting the attached station as their next stop
status: In Progress
assignee:
  - '@codex'
created_date: '2026-12-20T19:24:58Z'
updated_date: '2026-12-20T19:30:47Z'
labels: []
dependencies: []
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
ordinal: 68000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Answer station questions from live next-stop reports without predicting arrivals.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Scope results to the attached station code and report missing fleet separately
- [x] #2 Bound results and avoid extra railway calls
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Use a typed selection for both tools. Exercise concurrent requests with independent station and train selections.
<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Match next-stop reports locally and return the count and up to ten examples. Concurrent simulated provider requests stayed separate. Chromium verified removing the chip and omitting identifiers from history. Pending human review.
<!-- SECTION:FINAL_SUMMARY:END -->
