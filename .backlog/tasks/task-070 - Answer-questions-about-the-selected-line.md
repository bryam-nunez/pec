---
id: TASK-070
title: Answer questions about the selected line
status: In Progress
assignee:
  - '@codex'
created_date: '2026-12-20T19:31:56Z'
updated_date: '2026-12-20T19:36:04Z'
labels: []
dependencies: []
modified_files:
  - app/backend/operators/intelligence/pure/line.ts
  - app/interfaces/chat.ts
  - app/ui/control-center/chat-focus.ts
  - app/backend/operators/intelligence/effectful/railway-tools.ts
  - app/backend/runtime/railway-tools.ts
  - app/backend/pipelines/answer-chat.ts
  - app/backend/runtime/fleet-questions.ts
  - app/backend/operators/intelligence/pure/fleet-questions.test.ts
  - README.md
  - docs/railway-data.md
  - docs/architecture.md
ordinal: 70000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Answer passenger questions from the shared snapshot without additional outbound requests.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Use the attached line only and distinguish missing context from an empty line
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Add a read-only tool and exercise its boundary conditions against synthetic fleet data.
<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Verified against synthetic reports. Use the attached line only and distinguish missing context from an empty line. Pending human review.
<!-- SECTION:FINAL_SUMMARY:END -->
