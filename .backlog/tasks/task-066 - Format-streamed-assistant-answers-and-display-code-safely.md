---
id: TASK-066
title: Format streamed assistant answers and display code safely
status: In Progress
assignee:
  - '@codex'
created_date: '2026-12-20T19:17:38Z'
updated_date: '2026-12-20T19:27:12Z'
labels: []
dependencies: []
references:
  - app/ui/control-center/assistant.tsx
modified_files:
  - package.json
  - pnpm-lock.yaml
  - app/ui/control-center/answer.tsx
  - app/ui/control-center/answer.css
  - app/ui/control-center/assistant.tsx
  - app/ui/control-center/answer.test.tsx
  - README.md
ordinal: 66000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Railway answers contain Markdown markers and embedded code. Display formatted text and readable source while keeping model HTML inert.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Format emphasis, lists and tables during streaming and after completion
- [x] #2 Display fenced code and raw HTML without execution or remote content loading
- [x] #3 Keep wide content inside the chat panel and leave user text literal
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Exercise a passenger delay answer and active HTML payloads, render only assistant text, then verify layout and interaction.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Use pinned react-markdown and remark-gfm so parsing and tables stay in maintained libraries. Keep raw HTML as text and block external images.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Verified streamed and completed formatting, literal HTML and inert media in 240 passing tests and Chromium at desktop and mobile widths.
<!-- SECTION:FINAL_SUMMARY:END -->
