---
id: TASK-086
title: Cite official passenger procedures
status: In Progress
assignee:
  - '@codex'
created_date: '2026-12-20T20:09:59Z'
updated_date: '2026-12-20T20:21:07Z'
labels: []
dependencies: []
modified_files:
  - app/backend/operators/intelligence/effectful/insight-tools.ts
  - app/backend/operators/intelligence/pure/procedures.ts
  - app/backend/runtime/insight-tools.ts
  - app/backend/runtime/insights.test.ts
  - README.md
  - app/backend/operators/intelligence/effectful/railway-tools.ts
  - app/backend/pipelines/answer-chat.ts
  - app/backend/runtime/passenger-tools.ts
  - app/backend/runtime/railway-tools.test.ts
  - docs/architecture.md
  - docs/railway-data.md
ordinal: 86000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Cite official passenger procedures
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Retrieve source-linked Renfe passenger guidance and abstain on unsupported topics
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Implement with typed boundaries and fixtures, verify locally and document limitations.
<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Added source-linked guidance for delay claims and accessibility assistance. Pending human review.
<!-- SECTION:FINAL_SUMMARY:END -->
