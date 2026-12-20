---
id: TASK-089
title: Expand the assistant monitoring dashboard
status: In Progress
assignee:
  - '@codex'
created_date: '2026-12-20T20:10:04Z'
updated_date: '2026-12-20T20:21:11Z'
labels: []
dependencies: []
modified_files:
  - app/ui/control-center/activity-summary.ts
  - app/ui/control-center/nearby.test.ts
  - README.md
  - app/ui/control-center/activity.tsx
  - app/ui/control-center/assistant.tsx
  - app/ui/control-center/chat-header.tsx
  - app/ui/control-center/control-center.tsx
  - docs/architecture.md
  - docs/railway-data.md
ordinal: 89000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Expand the assistant monitoring dashboard
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Show latency, reliability, usage and live fleet metrics without storing conversations
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Implement with typed boundaries and fixtures, verify locally and document limitations.
<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Tracked the latest 50 request durations and tab-local usage alongside fleet metrics. Pending human review.
<!-- SECTION:FINAL_SUMMARY:END -->
