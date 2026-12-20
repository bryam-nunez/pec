---
id: TASK-061
title: Send tab-local conversations to the configured model
status: In Progress
assignee:
  - '@codex'
created_date: '2026-12-20T18:31:56Z'
updated_date: '2026-12-20T18:39:06Z'
labels: []
dependencies: []
references:
  - app/ui/control-center/assistant.tsx
  - app/backend/runtime/model.ts
modified_files:
  - app/backend/runtime/model.test.ts
  - app/interfaces/chat.ts
  - app/backend/pipelines/check-model.ts
  - app/backend/pipelines/answer-chat.ts
  - app/backend/runtime/chat.ts
  - app/api/chat/route.ts
  - app/api/chat/route.test.ts
  - app/ui/control-center/use-model-settings.ts
  - app/ui/control-center/use-chat.ts
  - app/ui/control-center/assistant.tsx
  - app/backend/runtime/model.ts
  - README.md
  - docs/development.md
  - docs/architecture.md
ordinal: 61000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
A passenger needs to send a question and follow up in the same tab without persisting chat on PEC.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Both approved provider protocols return a complete answer without streaming or tools
- [x] #2 Only the sending tab owns history and failed requests preserve the draft
- [x] #3 Requests reject unapproved destinations and invalid messages without leaking provider details
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Test the request boundary and provider formats, add a stateless generation pipeline, connect the composer, and verify isolation and failure behavior.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Chromium with live Gemma answered two synthetic turns. Checked a second tab, simulated a failed send and verified source reset. Anthropic tested with mock responses only. vp check passed with 21 unstable API warnings. ast-grep scan and 218 tests passed.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Enabled non-streaming chat with up to eight previous turns per request, approved model endpoints, tab-local history and manual retry. Railway tools remain disconnected. Awaiting human review.
<!-- SECTION:FINAL_SUMMARY:END -->
