---
id: TASK-111
title: Animate railway selections and follow reported positions
status: Done
assignee:
  - '@codex'
created_date: '2026-12-22T16:53:25Z'
updated_date: '2026-12-22T20:19:08Z'
labels: []
dependencies: []
ordinal: 111000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Keep the glass layout while adding motion to the map, panels and metrics.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Draw verified and estimated sections distinctly, reveal stations and dim unrelated traffic.
- [x] #2 Ease to the train, restore the network on Escape and let manual pans release Follow.
- [x] #3 Animate statistics and controls while honoring reduced motion.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Test animation and camera behavior, integrate with the workspace, then verify both motion preferences in the browser.

Remove the progressive reveal per review. Show the full route and mapped stops as each dataset arrives, independently of camera motion.

Try G. Toggle the desktop assistant from the header, preserve the conversation and draft, update camera padding, and retain the phone drawer.
<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Focused train selection, optional Follow and a collapsible desktop assistant give the map more room. Removed progressive drawing after review because it felt slow. Verified Follow with simulated positions, drag release, Escape, reduced motion and draft preservation in Chromium. All 356 tests passed.
<!-- SECTION:FINAL_SUMMARY:END -->
