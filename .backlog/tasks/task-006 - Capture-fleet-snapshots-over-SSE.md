---
id: TASK-006
title: Capture fleet snapshots over SSE
status: Done
assignee:
  - '@codex'
created_date: '2026-12-16T22:48:40Z'
updated_date: '2026-12-16T23:05:16Z'
labels: []
dependencies: []
references:
  - app/interfaces/fleet.ts
  - scripts/capture-fleet.ts
modified_files:
  - .gitignore
  - scripts/capture-fleet.ts
  - package.json
  - scripts/capture-fleet.test.ts
  - docs/development.md
ordinal: 6000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Record local replay input with one upstream stream.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Validate and store fleet snapshots as ignored NDJSON.
- [x] #2 Verify five minutes of SSE recording and start thirty minutes in the background.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Use a bounded SSE connection, normalize the provider timestamp and validate the fleet. Test offline and document the capture command.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Validated all 16 snapshots from the five-minute SSE capture. Confirmed the longer recorder received its first snapshot. All 19 tests, TypeScript, structural checks and pre-commit passed. Effect flags its SSE parser as unstable.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Committed in cc6a886. The SSE recorder writes validated local NDJSON and retains interrupted captures as partial files.
<!-- SECTION:FINAL_SUMMARY:END -->
