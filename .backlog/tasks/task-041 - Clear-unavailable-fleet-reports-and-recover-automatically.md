---
id: TASK-041
title: Clear unavailable fleet reports and recover automatically
status: In Progress
assignee:
  - '@codex'
created_date: '2026-12-19T23:42:20Z'
updated_date: '2026-12-20T00:01:08Z'
labels: []
dependencies: []
ordinal: 41000
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Distinguish outages from startup and zero trains
- [x] #2 Clear live data and restore fresh reports
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Propagate upstream failures through SSE and handle browser failures.
<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Added a shared outage signal and automatic reconnect. Verified server disconnect, new subscriptions, recovery and browser retry in tests. Simulated an outage in Chromium with a 345-train snapshot and observed the selected train, context and counts disappear, then the fleet return. Waiting and empty snapshots remain distinct.
<!-- SECTION:FINAL_SUMMARY:END -->
