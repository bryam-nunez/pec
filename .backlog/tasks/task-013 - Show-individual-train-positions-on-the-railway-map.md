---
id: TASK-013
title: Show individual train positions on the railway map
status: Done
assignee:
  - '@codex'
created_date: '2026-12-19T11:37:25Z'
updated_date: '2026-12-19T23:49:28Z'
labels: []
dependencies: []
ordinal: 13000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Operators need a geographical view of every reported train. Use the existing fleet state and MapLibre map with uniform circles. Clustering, inspection, live ingestion and delay styling are later increments.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Each position has a point keyed by its ID, including shared coordinates. Moving a train updates the existing map without resetting the camera.
- [x] #2 The latest fleet renders after map load. Empty and waiting states clear markers. Reconnection preserves the last valid positions.
- [x] #3 A controlled preview shows train positions without a provider connection and the behavior is documented and tested.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Test GeoJSON projection and snapshot changes. Add one MapLibre source and circle layer. Feed it the current fleet on load and update, then verify recorded positions and camera stability in a browser.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Chromium received a controlled recording before the map finished loading. The rendered layer exposed 102 distinct IDs at 95 locations. Train 17113 moved at zoom 12 with the same center, canvas and source. A simulated disconnect kept it visible. Empty and null events cleared every point. Storybook displayed six markers and a matching count.

Reviewed completed criteria and verification recorded in d41d0f5.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
The map uses a single GeoJSON source and a uniform circle layer. All 39 tests, six rule suites, production and Storybook builds passed. One existing capture warning remains. Overlapping positions are intentionally unclustered. The live provider remains disconnected. Pending human review.
<!-- SECTION:FINAL_SUMMARY:END -->
