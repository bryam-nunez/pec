---
id: TASK-076
title: Show tab-local AI activity
status: In Progress
assignee:
  - '@codex'
created_date: '2026-12-20T19:42:27Z'
updated_date: '2026-12-20T19:48:36Z'
labels: []
dependencies: []
modified_files:
  - app/ui/control-center/activity.tsx
  - app/backend/pipelines/answer-chat.ts
  - app/backend/runtime/railway-tools.test.ts
  - app/interfaces/chat.ts
  - app/ui/control-center/read-answer.ts
  - app/ui/control-center/assistant.tsx
  - app/ui/control-center/use-chat.ts
  - app/ui/control-center/control-center.tsx
  - app/backend/runtime/model.test.ts
  - app/ui/control-center/chat-header.tsx
  - app/backend/operators/intelligence/pure/passenger.test.ts
  - app/ui/control-center/read-answer.test.ts
  - README.md
  - docs/railway-data.md
  - docs/architecture.md
ordinal: 76000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Show tab-local AI activity
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Display request counts, errors and latency without retaining messages in metrics
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Exercise the feature with synthetic inputs and verify it against the existing chat boundaries.
<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Verified with simulated inputs. Display request counts, errors and latency without retaining messages in metrics. Pending human review.
<!-- SECTION:FINAL_SUMMARY:END -->
