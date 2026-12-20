---
id: TASK-093
title: Open train cards from assistant replies
status: In Progress
assignee: []
created_date: '2026-12-20T20:26:15Z'
updated_date: '2026-12-20T20:33:08Z'
labels: []
dependencies: []
modified_files:
  - app/ui/control-center/train-links.tsx
  - README.md
  - app/ui/control-center/answer.test.tsx
  - app/ui/control-center/answer.tsx
  - app/ui/control-center/assistant.tsx
  - app/ui/control-center/nearby.test.ts
  - docs/railway-data.md
ordinal: 93000
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Recognized train numbers in local and model answers open the current tab's train card safely.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Match exact fleet codes in rendered prose and tables and reuse tab selection.
<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Linked exact live numbers in streamed and local answers. Verified opening a filtered train card in Chromium. Pending human review.
<!-- SECTION:FINAL_SUMMARY:END -->
