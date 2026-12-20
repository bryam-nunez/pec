---
id: TASK-014
title: Group nearby trains with visible counts on the map
status: Done
assignee:
  - '@codex'
created_date: '2026-12-19T12:15:20Z'
updated_date: '2026-12-19T23:49:29Z'
labels: []
dependencies: []
ordinal: 14000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Operators need to see how many trains share a location while retaining a readable overview of the mainland. Keep all reported IDs available for inspection in later increments.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Nearby trains show a count and split as the view zooms in. Isolated trains remain individual circles.
- [x] #2 Trains sharing coordinates keep a count even at maximum zoom. Each report contributes once and the footer remains the full fleet count.
- [x] #3 Replacement snapshots update the groups without resetting the camera. Empty or waiting fleets clear counts and points.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Exercise a recorded shared location with a nearby train and a distant train. Configure native MapLibre clustering on the existing source, add count layers and a Storybook example, and verify zoom, replacement and clearing in Chromium. Defer hover, selection and delays.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Chromium initially showed three overlapping reports with no count at zoom 22. With the new layers the five-report example showed four near Madrid and a dot at Cádiz. At zoom 10 the Madrid group split into three and one. Zoom 22 kept the three distinct IDs in one group. Replacements changed three to two to one without moving the camera. Empty and null snapshots cleared all layers. At 1280 × 800 the 102-report recording yielded 14 groups and five individual dots, accounting for all 102 IDs once.

Reviewed completed criteria and verification recorded in 9aeb1ac.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
MapLibre now uses a 36-pixel radius to group nearby trains while the footer counts the entire fleet. The Train Clusters Storybook example checks the rendered group and the footer. The browser check, 39 tests, six rule suites and both builds passed. The existing Effect parser warning remains. Hover, selection and live ingestion are pending. Awaiting human review.
<!-- SECTION:FINAL_SUMMARY:END -->
