---
id: TASK-062
title: Stream assistant replies into the current tab
status: In Progress
assignee:
  - '@codex'
created_date: '2026-12-20T18:41:42Z'
updated_date: '2026-12-20T18:47:00Z'
labels: []
dependencies: []
references:
  - app/backend/runtime/chat.ts
  - app/ui/control-center/use-chat.ts
modified_files:
  - app/backend/runtime/model.test.ts
  - app/interfaces/chat.ts
  - app/backend/pipelines/answer-chat.ts
  - >-
    app/backend/operators/intelligence/effectful/provider/implementations/openai/stream.ts
  - app/backend/runtime/chat.ts
  - app/api/chat/route.ts
  - app/ui/control-center/read-answer.ts
  - app/ui/control-center/use-chat.ts
  - app/ui/control-center/assistant.tsx
  - app/ui/control-center/read-answer.test.ts
  - README.md
  - docs/architecture.md
  - docs/development.md
ordinal: 62000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Show incoming answer text immediately and prevent partial answers from becoming conversation history.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Both providers stream visible text before completion
- [x] #2 Interrupted replies preserve the draft and stay out of subsequent history
- [x] #3 Gemma bare and standard SSE completion markers both finish a turn
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Exercise streaming over the real chat route with split provider frames, adapt bare Gemma terminators, stream approved answer events and verify incremental rendering and interrupted sends.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Chromium showed 29 visible partial updates from 31 network chunks on a long Gemma reply. A faster response rendered all at once. Simulated interrupted retries kept only completed history. Mock Anthropic stream and both OpenAI terminator styles passed. 227 tests passed. vp check reported 23 warnings, no errors. ast-grep scan passed.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Enabled progressive text for both providers. Only a normal completion adds the pair to tab history. Interrupted replies restore the draft. Live Anthropic remains unverified. Pending human review.
<!-- SECTION:FINAL_SUMMARY:END -->
