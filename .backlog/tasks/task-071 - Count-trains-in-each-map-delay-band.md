---
id: TASK-071
title: Count trains in each map delay band
status: In Progress
assignee:
  - '@codex'
created_date: '2026-12-20T19:31:58Z'
updated_date: '2026-12-20T19:36:07Z'
labels: []
dependencies: []
modified_files:
  - app/backend/operators/intelligence/pure/distribution.ts
  - app/interfaces/delay-bands.ts
  - app/ui/control-center/network.ts
  - app/backend/operators/intelligence/effectful/railway-tools.ts
  - app/backend/runtime/railway-tools.ts
  - app/backend/pipelines/answer-chat.ts
  - app/backend/runtime/fleet-questions.ts
  - app/backend/operators/intelligence/pure/fleet-questions.test.ts
  - README.md
  - docs/railway-data.md
  - docs/architecture.md
ordinal: 71000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Answer passenger questions from the shared snapshot without additional outbound requests.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Match the map cutoffs including early and unknown reports
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Add a read-only tool and exercise its boundary conditions against synthetic fleet data.
<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Verified against synthetic reports. Match the map cutoffs including early and unknown reports. Pending human review.
<!-- SECTION:FINAL_SUMMARY:END -->
