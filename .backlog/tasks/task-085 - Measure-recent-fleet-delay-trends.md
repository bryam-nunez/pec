---
id: TASK-085
title: Measure recent fleet delay trends
status: In Progress
assignee:
  - '@codex'
created_date: '2026-12-20T20:09:57Z'
updated_date: '2026-12-20T20:21:06Z'
labels: []
dependencies: []
modified_files:
  - app/backend/operators/intelligence/effectful/insight-tools.ts
  - app/backend/runtime/insight-tools.ts
  - app/backend/runtime/insights.test.ts
  - app/interfaces/fleet-history.ts
  - README.md
  - >-
    app/backend/operators/ingestion/effectful/current-fleet/implementations/memory.ts
  - app/backend/operators/ingestion/effectful/current-fleet/service.ts
  - app/backend/operators/intelligence/effectful/railway-tools.ts
  - app/backend/pipelines/answer-chat.ts
  - app/backend/runtime/passenger-tools.ts
  - app/backend/runtime/railway-tools.test.ts
  - docs/architecture.md
  - docs/railway-data.md
ordinal: 85000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Measure recent fleet delay trends
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Use bounded minute samples from the shared fleet and disclose gaps
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Implement with typed boundaries and fixtures, verify locally and document limitations.
<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Kept up to one hour of per-minute fleet aggregates and reported gaps. Pending human review.
<!-- SECTION:FINAL_SUMMARY:END -->
