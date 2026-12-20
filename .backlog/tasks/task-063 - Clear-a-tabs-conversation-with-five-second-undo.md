---
id: TASK-063
title: Clear a tab's conversation with five-second undo
status: In Progress
assignee:
  - '@codex'
created_date: '2026-12-20T18:51:42Z'
updated_date: '2026-12-20T18:54:55Z'
labels: []
dependencies: []
references:
  - app/ui/control-center/assistant.tsx
  - app/ui/control-center/use-chat.ts
modified_files:
  - app/ui/control-center/use-chat.ts
  - app/ui/control-center/model-settings.tsx
  - app/ui/control-center/assistant.tsx
  - README.md
  - docs/development.md
ordinal: 63000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Let a passenger start over from the header and recover an accidental clear without sending old history.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Hide clear when empty and preserve draft, settings and map selection
- [x] #2 Cancel pending answers and ignore late completions
- [x] #3 Undo restores completed turns for five seconds or until the next send
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Exercise clearing in Chromium, wire the header control to tab state, check abort and undo behavior, and document the interaction.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Chromium with simulated replies verified empty state, draft preservation, undo, cancellation, clean history on immediate resend and expiry at phone width. Map selection and model configuration remain outside clear. All 227 tests passed, vp check reported 23 warnings and no errors. ast-grep scan passed.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Added Clear conversation beside settings. Preserve drafts and allow undo for completed turns until five seconds elapse or the next send begins. Awaiting human review.
<!-- SECTION:FINAL_SUMMARY:END -->
