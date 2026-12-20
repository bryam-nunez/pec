---
id: TASK-015
title: Preview train and cluster delays on hover
status: Done
assignee:
  - '@codex'
created_date: '2026-12-19T13:24:24Z'
updated_date: '2026-12-19T23:49:29Z'
labels: []
dependencies: []
ordinal: 15000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Operators need a quick view of delays under the pointer while keeping the map available for navigation. Keep selection and inspection separate.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Hovering a single train shows its code and formatted delay. A cluster shows only the total, number running late and worst delay.
- [x] #2 Only positive delays count as late. Unknown reports count toward the total. Show unknown metrics when every delay is missing.
- [x] #3 Refresh a stationary preview on fleet updates. Dismiss on leave, navigation and fleet loss. Stale lookups cannot reopen it.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Test delay summaries, then connect one MapLibre popup to the existing train layers and current snapshot. Exercise controlled data in Storybook and Chromium, document the behavior and verify project checks.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Chromium showed the Madrid reports with delays of 0, 7 and 1 minutes as three trains, two late and a worst delay of seven minutes. The Storybook example adds a fourth train with an unknown delay and checks switching to train 00005 in Cádiz. A separate story covers all unknown delays. With a stationary pointer, controlled updates changed the group to a single train, then cleared it. Deliberately delayed cluster results were ignored after moving, leaving, zooming and replacing the fleet.

Reviewed completed criteria and verification recorded in 0b191e5.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
The map reuses one popup and looks up reports by ID in the current snapshot. The 49 tests, six rule suites, app and Storybook builds and Chromium checks passed. The existing Effect parser warning remains. No live provider or persistent selection is included. Pending human review.
<!-- SECTION:FINAL_SUMMARY:END -->
