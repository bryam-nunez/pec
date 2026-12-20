---
id: TASK-064
title: Focus the question box from the conversation area
status: In Progress
assignee:
  - '@codex'
created_date: '2026-12-20T18:59:34Z'
updated_date: '2026-12-20T19:04:55Z'
labels: []
dependencies: []
references:
  - app/ui/control-center/assistant.tsx
  - app/ui/control-center/use-chat.ts
modified_files:
  - app/ui/control-center/assistant.tsx
  - README.md
  - app/ui/control-center/use-chat.ts
ordinal: 64000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Let passengers start typing after clicking or tapping the chat body without aiming for the composer.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Click or tap focuses the enabled composer
- [x] #2 Dragging to select text and using settings leave focus alone
- [x] #3 Ctrl+Shift+O starts a new conversation and focuses the composer with the same cancellation, draft and undo behavior as Clear
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Reproduce the missing focus, handle clicks on the transcript and verify desktop and touch interactions in Chromium.

Support the new chat shortcut from the workspace and the composer, skipping modals and repeated keydown events.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Chromium reproduced the initial failure. After the fix, clicking an empty area or message and tapping at phone width enabled immediate typing. Drag selection and settings passed. All 227 tests passed, vp check reported 23 warnings, ast-grep scan passed.

Ctrl+Shift+O passed in headless Chromium, including modal exclusion, clearing and refocusing, draft preservation, pending cancellation, undo and opening the narrow drawer. vp check and ast-grep scan passed.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Click or tap to type, or use Ctrl+Shift+O for a fresh conversation with the draft preserved and five-second Undo. Awaiting human review.
<!-- SECTION:FINAL_SUMMARY:END -->
