---
id: TASK-072
title: Flag destinations with multiple late trains
status: In Progress
assignee:
  - '@codex'
created_date: '2026-12-20T19:32:00Z'
updated_date: '2026-12-20T19:36:09Z'
labels: []
dependencies: []
modified_files:
  - app/backend/operators/intelligence/pure/destinations.ts
  - app/backend/operators/intelligence/effectful/railway-tools.ts
  - app/backend/runtime/railway-tools.ts
  - app/backend/pipelines/answer-chat.ts
  - app/backend/runtime/fleet-questions.ts
  - app/backend/operators/intelligence/pure/fleet-questions.test.ts
  - README.md
  - docs/railway-data.md
  - docs/architecture.md
ordinal: 72000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Answer passenger questions from the shared snapshot without additional outbound requests.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Group by destination code with at least two late reports and avoid inferring a cause
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Add a read-only tool and exercise its boundary conditions against synthetic fleet data.
<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Verified against synthetic reports. Group by destination code with at least two late reports and avoid inferring a cause. Pending human review.
<!-- SECTION:FINAL_SUMMARY:END -->
