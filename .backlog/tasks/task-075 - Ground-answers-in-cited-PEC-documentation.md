---
id: TASK-075
title: Ground answers in cited PEC documentation
status: In Progress
assignee:
  - '@codex'
created_date: '2026-12-20T19:42:25Z'
updated_date: '2026-12-20T19:48:34Z'
labels: []
dependencies: []
modified_files:
  - app/backend/operators/intelligence/pure/guide.ts
  - app/backend/pipelines/answer-chat.ts
  - app/backend/runtime/railway-tools.test.ts
  - app/backend/operators/intelligence/effectful/railway-tools.ts
  - app/backend/operators/intelligence/effectful/passenger-tools.ts
  - app/backend/runtime/railway-tools.ts
  - app/backend/runtime/passenger-tools.ts
  - app/interfaces/chat.ts
  - app/ui/control-center/read-answer.ts
  - app/raw.d.ts
  - app/ui/control-center/chat-header.tsx
  - app/backend/operators/intelligence/pure/passenger.test.ts
  - app/ui/control-center/read-answer.test.ts
  - README.md
  - docs/railway-data.md
  - docs/architecture.md
ordinal: 75000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Ground answers in cited PEC documentation
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Retrieve relevant local passages and cite the source section without inventing railway protocols
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Exercise the feature with synthetic inputs and verify it against the existing chat boundaries.
<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Verified with simulated inputs. Retrieve relevant local passages and cite the source section without inventing railway protocols. Pending human review.
<!-- SECTION:FINAL_SUMMARY:END -->
