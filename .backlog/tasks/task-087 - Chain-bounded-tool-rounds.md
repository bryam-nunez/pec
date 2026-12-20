---
id: TASK-087
title: Chain bounded tool rounds
status: In Progress
assignee:
  - '@codex'
created_date: '2026-12-20T20:10:01Z'
updated_date: '2026-12-20T20:21:09Z'
labels: []
dependencies: []
modified_files:
  - app/backend/operators/intelligence/effectful/insight-tools.ts
  - app/backend/operators/intelligence/pure/tool-budget.ts
  - app/backend/runtime/insight-tools.ts
  - app/backend/runtime/insights.test.ts
  - README.md
  - app/backend/operators/intelligence/effectful/railway-tools.ts
  - app/backend/pipelines/answer-chat.ts
  - app/backend/runtime/passenger-tools.ts
  - app/backend/runtime/railway-tools.test.ts
  - docs/architecture.md
  - docs/railway-data.md
ordinal: 87000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Chain bounded tool rounds
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Allow dependent lookups with a hard stop and no repeated tool loop
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Implement with typed boundaries and fixtures, verify locally and document limitations.
<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Allowed four generations with repeated-call and call-count stops. Pending human review.
<!-- SECTION:FINAL_SUMMARY:END -->
