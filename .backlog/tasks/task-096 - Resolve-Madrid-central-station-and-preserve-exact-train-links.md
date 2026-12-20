---
id: TASK-096
title: Resolve Madrid central station and preserve exact train links
status: In Progress
assignee: []
created_date: '2026-12-20T20:36:41Z'
updated_date: '2026-12-20T20:42:24Z'
labels: []
dependencies: []
modified_files:
  - app/backend/runtime/railway-directory.ts
  - app/interfaces/railway-directory.test.ts
  - app/interfaces/railway-directory.ts
  - README.md
  - app/backend/operators/intelligence/effectful/insight-tools.ts
  - app/backend/pipelines/answer-chat.ts
  - app/backend/runtime/insight-tools.ts
  - app/backend/runtime/stations.ts
  - app/interfaces/chat-map.ts
  - app/ui/control-center/answer.tsx
  - app/ui/control-center/assistant.tsx
  - app/ui/control-center/change-map.ts
  - app/ui/control-center/map-commands.ts
  - app/ui/control-center/nearby.test.ts
  - app/ui/control-center/nearby.ts
  - app/ui/control-center/select-public-train.ts
  - app/ui/control-center/train-links.tsx
  - app/ui/control-center/use-chat.ts
  - docs/railway-data.md
ordinal: 96000
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Offer real station choices for ambiguous names and let the assistant search the station and train directory.
- [x] #2 Repeated public numbers open the exact result. Expired IDs never open another train.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Present actual Madrid station choices, resume the question on selection, bind results to exact live IDs and expose bounded directory search.
<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Verified three Madrid stations and the R11 card using a synthetic duplicate 15888 in Chromium. Added tests for paged search, hidden and expired train results. Pending review.
<!-- SECTION:FINAL_SUMMARY:END -->
