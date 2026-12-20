---
id: TASK-065
title: Answer which trains are running late from the current fleet
status: In Progress
assignee:
  - '@codex'
created_date: '2026-12-20T19:07:17Z'
updated_date: '2026-12-20T19:14:45Z'
labels: []
dependencies: []
references:
  - app/backend/pipelines/answer-chat.ts
  - app/backend/runtime/chat.ts
modified_files:
  - app/backend/runtime/railway-tools.test.ts
  - app/backend/operators/intelligence/pure/train-delays.ts
  - app/backend/operators/intelligence/effectful/railway-tools.ts
  - app/backend/pipelines/answer-chat.ts
  - app/backend/runtime/chat-model.ts
  - app/backend/runtime/chat.ts
  - app/backend/runtime/railway-tools.ts
  - app/backend/operators/intelligence/pure/train-delays.test.ts
  - README.md
  - docs/railway-data.md
  - docs/architecture.md
  - docs/development.md
ordinal: 65000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Give passengers a grounded network-wide delay summary from PEC's latest snapshot while keeping railway access local.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Return the late count and up to ten most delayed trains with snapshot time and source, distinguishing missing data and recordings
- [x] #2 Both model protocols can call the local tool and stream an answer in a bounded exchange without additional railway requests
- [x] #3 Keep tool traffic out of browser history and preserve direct streaming for ordinary questions
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Test the projection and provider exchanges, inject the shared fleet into a request-scoped toolkit, verify a synthetic question and document limits.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Chromium with configured Gemma and four synthetic trains reported both delays (17 and 3 minutes), one unknown, recording status and UTC time. Mocked provider tests verify both protocols, request count, unknown tool rejection and direct streaming. 233 tests passed, ast-grep scan passed, vp check reported 26 warnings and zero errors.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Added a network-wide in-memory delay tool and a two-step generation limit. Only the ten most delayed trains and summary counts go to the model on a lookup. Live Anthropic remains unverified. Pending human review.
<!-- SECTION:FINAL_SUMMARY:END -->
