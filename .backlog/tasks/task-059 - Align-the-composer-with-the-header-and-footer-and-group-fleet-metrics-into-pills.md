---
id: TASK-059
title: >-
  Align the composer with the header and footer and group fleet metrics into
  pills
status: In Progress
assignee:
  - '@codex'
created_date: '2026-12-20T18:01:31Z'
updated_date: '2026-12-20T18:13:14Z'
labels: []
dependencies: []
references:
  - app/ui/control-center/summary.tsx
  - app/ui/control-center/workspace.css
modified_files:
  - app/ui/control-center/control-center.test.tsx
  - app/ui/control-center/summary.tsx
  - app/ui/control-center/workspace.css
  - docs/development.md
  - app/ui/control-center/control-center.stories.tsx
  - app/ui/control-center/assistant.tsx
  - app/ui/control-center/network-header.tsx
ordinal: 59000
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Fleet count, running late and worst delay show prominent values with muted captions and retain existing actions.
- [x] #2 Active filters remain removable between metrics, including on narrow screens, and the footer aligns with the assistant composer.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Use a shared 48px height and verify the composer and three metric pills on desktop and phone with filters and multiline drafts.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
The user chose single-line pills and a compact composer after reviewing the stacked layout.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Matched header, footer and single-line composer at 48 px. Adjusted pills to 28 px and the input to 36 px with a 12 px caption. Verified filter removal and metric actions at desktop and phone widths using a recording. The input grows upward for longer drafts.
<!-- SECTION:FINAL_SUMMARY:END -->
