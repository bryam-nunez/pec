---
id: TASK-104
title: Keep monitoring in the main header only
status: In Progress
assignee: []
created_date: '2026-12-20T21:53:38Z'
updated_date: '2026-12-20T21:54:39Z'
labels: []
dependencies: []
modified_files:
  - app/ui/control-center/chat-header.test.tsx
  - README.md
  - app/ui/control-center/activity-summary.ts
  - app/ui/control-center/activity.tsx
  - app/ui/control-center/assistant.tsx
  - app/ui/control-center/chat-header.tsx
  - app/ui/control-center/nearby.test.ts
  - app/ui/control-center/use-chat.ts
ordinal: 104000
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Remove the assistant activity button and unused per-tab counters while preserving chat controls and the main monitoring toggle.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Remove the obsolete panel and verify the header after a conversation.
<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Verified the rendered chat header after a completed answer, monitoring tests and structural checks. Pending review.
<!-- SECTION:FINAL_SUMMARY:END -->
