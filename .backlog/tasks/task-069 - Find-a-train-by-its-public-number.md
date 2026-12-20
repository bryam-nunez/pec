---
id: TASK-069
title: Find a train by its public number
status: In Progress
assignee:
  - '@codex'
created_date: '2026-12-20T19:31:53Z'
updated_date: '2026-12-20T19:36:02Z'
labels: []
dependencies: []
modified_files:
  - app/backend/operators/intelligence/pure/number.ts
  - app/backend/operators/intelligence/pure/selection.ts
  - app/backend/runtime/railway-tools.test.ts
  - app/backend/operators/intelligence/effectful/railway-tools.ts
  - app/backend/runtime/railway-tools.ts
  - app/backend/pipelines/answer-chat.ts
  - app/backend/runtime/fleet-questions.ts
  - app/backend/operators/intelligence/pure/fleet-questions.test.ts
  - README.md
  - docs/railway-data.md
  - docs/architecture.md
ordinal: 69000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Answer passenger questions from the shared snapshot without additional outbound requests.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Preserve leading zeroes and return all matching services up to ten without exposing internal IDs
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Add a read-only tool and exercise its boundary conditions against synthetic fleet data.
<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Verified against synthetic reports. Preserve leading zeroes and return all matching services up to ten without exposing internal IDs. Pending human review.
<!-- SECTION:FINAL_SUMMARY:END -->
