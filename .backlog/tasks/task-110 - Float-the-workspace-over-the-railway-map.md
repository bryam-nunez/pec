---
id: TASK-110
title: Float the workspace over the railway map
status: Done
assignee:
  - '@codex'
created_date: '2026-12-22T16:17:25Z'
updated_date: '2026-12-22T16:45:01Z'
labels: []
dependencies: []
ordinal: 110000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Explore the agreed B+C design on its own branch while preserving train selection and the assistant.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Map fills the workspace with inset panels and readable railway metrics.
- [x] #2 Desktop and phone controls stay usable in both themes.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Adapt the alignment check, style the panels, keep camera bounds clear of controls and verify with the recorded fleet.
<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
The map fills the window and centers selections in the clear area between floating panels. Checked both themes in Chromium with recorded and live data, verified reduced transparency and measured 36px desktop and 44px touch controls. Camera and control-center tests passed.
<!-- SECTION:FINAL_SUMMARY:END -->
