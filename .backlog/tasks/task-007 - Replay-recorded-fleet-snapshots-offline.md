---
id: TASK-007
title: Replay recorded fleet snapshots offline
status: Done
assignee:
  - '@codex'
created_date: '2026-12-16T23:05:17Z'
updated_date: '2026-12-19T23:49:22Z'
labels: []
dependencies: []
references:
  - app/interfaces/fleet.ts
  - app/backend/pipelines/replay-fleet.ts
modified_files:
  - app/backend/pipelines/replay-fleet.ts
  - scripts/replay-fleet.ts
  - package.json
  - app/backend/pipelines/replay-fleet.test.ts
  - docs/development.md
ordinal: 7000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Drive map development from recorded fleet events without upstream calls.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Replay validated snapshots in order with the first immediate and subsequent timing scaled by speed.
- [x] #2 Exercise offline replay with the five-minute recording, automate edge cases and document usage.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Expose an Effect stream and a local preview command. Use the original publication times and reject incomplete captures.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Replayed all 16 snapshots at 60x. The Effect test clock verified uneven gaps and processing overhead. All 27 tests, type checks and structural checks passed.

Reviewed completed criteria and verification recorded in 0957490.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
The offline stream validates the full recording in memory and preserves original timestamps. The preview selects the newest completed capture by default. Pending human review.
<!-- SECTION:FINAL_SUMMARY:END -->
