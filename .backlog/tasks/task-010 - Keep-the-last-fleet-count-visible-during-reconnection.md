---
id: TASK-010
title: Keep the last fleet count visible during reconnection
status: Done
assignee:
  - '@codex'
created_date: '2026-12-19T09:59:01Z'
updated_date: '2026-12-19T23:49:25Z'
labels: []
dependencies: []
ordinal: 10000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Operators need to know when the displayed fleet may be stale while keeping the map available.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 One browser subscription updates the footer without reloading. Null means waiting and an empty fleet means zero.
- [x] #2 A dropped connection preserves the count with a reconnecting warning until a valid message arrives.
- [x] #3 Unmounting closes the connection. Storybook previews work offline.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Test the footer warning and subscription lifecycle, connect a client wrapper to the existing endpoint and verify recovery with controlled browser events. Leave positions and upstream ingestion for later.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Chromium received real null over SSE. Simulated messages and error/open events gave 102 trains, 102 trains with Reconnecting through reopen, 105 trains, zero, then waiting. One connection and the same map node persisted. The subscription test verifies cleanup. Storybook uses the offline shell.

Reviewed completed criteria and verification recorded in 9be9904. TASK-041 supersedes count retention on outages.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
The browser validates fleet events and retains the last count with a warning until a valid event arrives. 35 tests, structural checks and both builds passed. Real provider outages and train markers are outside this increment. Pending human review.
<!-- SECTION:FINAL_SUMMARY:END -->
