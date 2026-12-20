---
id: TASK-106
title: Switch PEC between English and Spanish
status: In Progress
assignee: []
created_date: '2026-12-20T22:14:59Z'
updated_date: '2026-12-20T22:21:47Z'
labels: []
dependencies: []
modified_files:
  - app/ui/control-center/map-language.ts
  - app/ui/language.tsx
  - app/ui/monitoring/formats.ts
  - app/ui/monitoring/overview.test.tsx
  - README.md
  - app/backend/pipelines/answer-chat.ts
  - app/interfaces/chat.ts
  - app/ui/control-center/answer.tsx
  - app/ui/control-center/assistant.tsx
  - app/ui/control-center/change-map.ts
  - app/ui/control-center/chat-filters.ts
  - app/ui/control-center/chat-focus.ts
  - app/ui/control-center/chat-header.tsx
  - app/ui/control-center/chat-map.test.ts
  - app/ui/control-center/chat-station.ts
  - app/ui/control-center/control-center.tsx
  - app/ui/control-center/filter-panel.tsx
  - app/ui/control-center/inspect-map.ts
  - app/ui/control-center/map-commands.ts
  - app/ui/control-center/model-settings.tsx
  - app/ui/control-center/nearby.ts
  - app/ui/control-center/network-header.tsx
  - app/ui/control-center/notice-panel.tsx
  - app/ui/control-center/railway-map/cluster-choices.tsx
  - app/ui/control-center/railway-map/map-controls.tsx
  - app/ui/control-center/railway-map/railway-map.tsx
  - app/ui/control-center/railway-map/train-interactions.ts
  - app/ui/control-center/railway-map/train-preview.test.ts
  - app/ui/control-center/railway-map/train-preview.ts
  - app/ui/control-center/read-answer.test.ts
  - app/ui/control-center/read-answer.ts
  - app/ui/control-center/select-public-train.ts
  - app/ui/control-center/station-panel.tsx
  - app/ui/control-center/summary.tsx
  - app/ui/control-center/toolbar.tsx
  - app/ui/control-center/train-journey.tsx
  - app/ui/control-center/train-label.tsx
  - app/ui/control-center/train-links.tsx
  - app/ui/control-center/train-panel.tsx
  - app/ui/control-center/train-stops.tsx
  - app/ui/control-center/use-chat.ts
  - app/ui/control-center/use-explorer.ts
  - app/ui/control-center/use-model-settings.ts
  - app/ui/control-center/use-notices.ts
  - app/ui/control-center/workspace.css
  - app/ui/monitoring/health.tsx
  - app/ui/monitoring/overview.tsx
ordinal: 106000
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Switch the interface and future assistant replies between English and Spanish without losing the map or chat, remember the browser preference and localize monitoring.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Share a React language setting across the header, map, assistant and monitoring. Verify both languages with tests and a live browser.
<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Verified 315 tests, localized monitoring and map labels, browser persistence, retained filters, draft and canvas, plus a Spanish live answer. Pending review.
<!-- SECTION:FINAL_SUMMARY:END -->
