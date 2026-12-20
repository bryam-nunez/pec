---
id: TASK-008
title: Distinguish waiting for the fleet from an empty snapshot
status: Done
assignee:
  - '@codex'
created_date: '2026-12-18T15:09:51Z'
updated_date: '2026-12-19T23:49:23Z'
labels: []
dependencies: []
references:
  - app/ui/control-center/control-center.tsx
  - app/page.tsx
  - app/interfaces/fleet.ts
modified_files:
  - app/ui/control-center/control-center.test.tsx
  - app/ui/control-center/control-center.tsx
  - app/backend/pipelines/current-fleet.test.ts
  - app/backend/pipelines/current-fleet.ts
  - app/page.tsx
  - app/ui/control-center/control-center.stories.tsx
  - docs/architecture.md
ordinal: 8000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Operators can explore the map while the server waits for its first valid snapshot. Share current state in memory without replay or history. Streaming to open tabs is a later increment.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Until the first snapshot the map stays mounted and the footer shows a waiting status without a count.
- [x] #2 A valid empty snapshot reports zero. Readers share the latest valid snapshot without receiving earlier history.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Test the footer and shared snapshot separately. Use the existing fleet contract with an in-memory SubscriptionRef. Render the current count on page load and preview waiting and empty states in Storybook. Defer the live connection.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
The production page rendered the map and waiting label without a count. Server rendering tests cover unknown, zero, one and ten. Ten late readers saw the latest snapshot after an invalid publish failed. 32 tests passed, Vite+ checks and both builds passed.

Reviewed completed criteria and verification recorded in 8171cf5.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
The current snapshot is held per server process and read on each page request. The map stays independent of fleet availability. No live producer or stream to open tabs is connected yet. Pending human review.
<!-- SECTION:FINAL_SUMMARY:END -->
