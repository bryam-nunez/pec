---
id: TASK-090
title: Show nearby trains around a city or station
status: In Progress
assignee:
  - '@codex'
created_date: '2026-12-20T20:11:37Z'
updated_date: '2026-12-20T20:21:12Z'
labels: []
dependencies: []
modified_files:
  - app/backend/operators/intelligence/effectful/insight-tools.ts
  - app/backend/runtime/insight-tools.ts
  - app/backend/runtime/insights.test.ts
  - app/interfaces/nearby.ts
  - app/ui/control-center/nearby.test.ts
  - app/ui/control-center/nearby.ts
  - README.md
  - app/backend/operators/intelligence/effectful/railway-tools.ts
  - app/backend/pipelines/answer-chat.ts
  - app/backend/runtime/passenger-tools.ts
  - app/backend/runtime/railway-tools.test.ts
  - app/interfaces/chat-map.ts
  - app/interfaces/map-command.ts
  - app/ui/control-center/change-map.ts
  - app/ui/control-center/map-commands.ts
  - app/ui/control-center/network.ts
  - app/ui/control-center/use-explorer.ts
  - docs/architecture.md
  - docs/railway-data.md
ordinal: 90000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Resolve Madrid and other nearby train queries locally. Use live positions, not endpoints.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Report radius and matching trains, update the sending map, reject ambiguous locations and keep filtering live
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Use local station coordinates, a bounded radius and geographic distance. Test against a far train headed to Madrid.
<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Applied geographic filtering to new snapshots with a 25 km default around Madrid Atocha. Pending human review.
<!-- SECTION:FINAL_SUMMARY:END -->
