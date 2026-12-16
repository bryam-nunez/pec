---
id: TASK-005
title: Define the train position and fleet snapshot interface
status: In Progress
assignee:
  - '@codex'
created_date: '2026-12-16T22:28:29Z'
updated_date: '2026-12-16T22:35:47Z'
labels: []
dependencies: []
references:
  - docs/architecture.md
  - app/interfaces/fleet.ts
modified_files:
  - app/interfaces/fleet.ts
  - app/interfaces/fleet.test.ts
  - docs/architecture.md
ordinal: 5000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Give captured replay data and live ingestion the same validated shape for the map.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Validate train identity, coordinates, timing and delay with Effect Schema.
- [x] #2 Document the shared interface and exercise valid and invalid snapshots.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Use Effect Schema for a small shared fleet snapshot, preserving separate observation and publication times, text identifiers, signed delays and position provenance. Check edge cases and document the shape.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
All 17 tests passed, including 13 fleet cases. Vite+ checks, TypeScript and ast-grep passed.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Replay and live ingestion can share one validated snapshot. Keep train codes as text and distinguish unknown delay from on-time. Ingestion will map timestamp to observedAt. Pending human review.
<!-- SECTION:FINAL_SUMMARY:END -->
