---
id: TASK-017
title: Select trains from the map in the side panel
status: Done
assignee:
  - '@codex'
created_date: '2026-12-19T14:11:20Z'
updated_date: '2026-12-19T23:49:31Z'
labels: []
dependencies: []
ordinal: 17000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Operators need the complete list behind a numbered circle and a way to select one train without covering the map.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Click or tap a group to replace the assistant with all member codes and delays, sorted with the largest delays first. Directly clicking a single train selects it.
- [x] #2 Selecting a row identifies a train by its unique ID. Keep the selection and current reports in sync across updates, drop departed trains, and handle stale lookups.
- [x] #3 The list scrolls on narrow screens. Closing restores the assistant. The fleet count, hover preview and camera still work.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Exercise a Madrid group, reuse MapLibre member lookup, and keep selected IDs in the workspace. Test sorting, updates, closing, keyboard and touch interaction, then document and verify.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Chromium with simulated fleet updates: selected 20327 from the four-train Madrid group. Its delay changed from 7 to 24 minutes, the row moved to the top and the highlight followed the train out of the cluster. Verified direct selection in Cádiz, dismissal, stale lookups, departed IDs, the fleet count, hover, camera position, a scrollable 35-train list and emulated phone taps at 390 × 844. The Train Clusters Storybook interaction passed.

Reviewed completed criteria and verification recorded in 2e720a1. TASK-035 and TASK-040 replace the assistant list and group navigation with cluster zoom and a floating card.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Clicking a group opens a delay-sorted list in the assistant panel. The list tracks the original train IDs through updates. Closing restores the assistant. Updated the architecture and development guides. All 52 tests and 8 structural rule suites passed, as did the app and Storybook builds. Vite+ checks reported the existing unstable Sse.makeParser warning. Live ingestion remains separate. Awaiting human review.
<!-- SECTION:FINAL_SUMMARY:END -->
