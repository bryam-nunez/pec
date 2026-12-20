---
id: TASK-073
title: Apply assistant map requests to the sending tab
status: In Progress
assignee:
  - '@codex'
created_date: '2026-12-20T19:42:21Z'
updated_date: '2026-12-20T19:48:30Z'
labels: []
dependencies: []
modified_files:
  - app/interfaces/chat-map.ts
  - app/backend/pipelines/answer-chat.ts
  - app/backend/runtime/railway-tools.test.ts
  - app/backend/operators/intelligence/effectful/railway-tools.ts
  - app/backend/operators/intelligence/effectful/passenger-tools.ts
  - app/backend/runtime/railway-tools.ts
  - app/backend/runtime/passenger-tools.ts
  - app/interfaces/chat.ts
  - app/ui/control-center/read-answer.ts
  - app/ui/control-center/assistant.tsx
  - app/ui/control-center/use-chat.ts
  - app/ui/control-center/control-center.tsx
  - app/ui/control-center/chat-header.tsx
  - app/backend/operators/intelligence/pure/passenger.test.ts
  - app/ui/control-center/read-answer.test.ts
  - README.md
  - docs/railway-data.md
  - docs/architecture.md
ordinal: 73000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Apply assistant map requests to the sending tab
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Apply only late or reset after a successful stream and ignore aborted requests
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Exercise the feature with synthetic inputs and verify it against the existing chat boundaries.
<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Verified with simulated inputs. Apply only late or reset after a successful stream and ignore aborted requests. Pending human review.
<!-- SECTION:FINAL_SUMMARY:END -->
