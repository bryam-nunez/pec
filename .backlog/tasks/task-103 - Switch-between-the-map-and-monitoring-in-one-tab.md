---
id: TASK-103
title: Switch between the map and monitoring in one tab
status: In Progress
assignee: []
created_date: '2026-12-20T21:33:51Z'
updated_date: '2026-12-20T21:37:03Z'
labels: []
dependencies: []
modified_files:
  - README.md
  - app/ui/control-center/control-center.tsx
  - app/ui/control-center/network-header.tsx
  - app/ui/control-center/use-chat.ts
  - app/ui/control-center/use-explorer.ts
  - app/ui/control-center/workspace.css
  - app/ui/monitoring/overview.tsx
  - app/ui/monitoring/pane.tsx
ordinal: 103000
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Switch full views from the pulse button without opening a new tab or losing map state.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Keep the workspace mounted, replace the floating dialog and verify switching and shortcuts.
<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Verified the toggle stays in place, uses one tab and preserves the map canvas on desktop and phone. Escape returns to the map. Pending review.
<!-- SECTION:FINAL_SUMMARY:END -->
