---
id: TASK-012
title: Retain the latest fleet snapshot in React
status: Done
assignee:
  - '@codex'
created_date: '2026-12-19T11:16:07Z'
updated_date: '2026-12-19T23:49:27Z'
labels: []
dependencies: []
ordinal: 12000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
A train can move while the fleet count stays constant. Keep the whole current snapshot available to the workspace before adding map markers.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The page passes the initial snapshot and a single browser subscription replaces it even when only train positions change.
- [x] #2 The footer derives its count from the snapshot, distinguishes waiting from zero and preserves the last fleet during invalid messages and reconnection.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Exercise same-count updates and initial rendering. Keep the latest validated snapshot in React state, derive the count at render time and check the existing behaviors with controlled data. Leave map layers and ingestion unchanged.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Chromium received the real initial null. Injecting two recorded 102-train events into the production page changed the longitude of ld-17113 in the rendered workspace props from -4.5857377 to -4.591029. Simulated reconnect and invalid data preserved it. Empty and null messages gave zero and waiting respectively. The same map node and one subscription remained.

Reviewed completed criteria and verification recorded in dc9ed0c.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
The server passes the full snapshot to React. The workspace holds the latest validated fleet and derives its footer count. 36 tests, structural checks, production and Storybook builds passed. Vite+ reported one existing capture warning. Map markers and live ingestion are later increments. Pending human review.
<!-- SECTION:FINAL_SUMMARY:END -->
