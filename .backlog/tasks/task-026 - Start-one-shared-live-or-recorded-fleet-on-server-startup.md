---
id: TASK-026
title: Start one shared live or recorded fleet on server startup
status: Done
assignee:
  - '@codex'
created_date: '2026-12-19T17:06:11Z'
updated_date: '2026-12-19T23:49:39Z'
labels: []
dependencies: []
modified_files:
  - app/backend/pipelines/fleet-source.test.ts
  - app/backend/pipelines/fleet-source.ts
  - app/backend/pipelines/current-fleet.ts
  - app/backend/ingestion/fleet-parser.ts
  - scripts/capture-fleet.ts
  - scripts/capture-fleet.test.ts
  - instrumentation.ts
  - app/page.tsx
  - app/ui/control-center/live-control-center.tsx
  - app/ui/control-center/control-center.tsx
  - docs/development.md
  - docs/architecture.md
  - docs/railway-data.md
  - app/config/fleet.ts
  - package.json
  - app/backend/ingestion/railway-provider.ts
  - app/backend/ingestion/railway-provider.test.ts
  - app/ui/control-center/control-center.test.tsx
ordinal: 26000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Publish to the shared fleet before passengers connect.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 One live subscription serves all passengers and reconnects on interruption
- [x] #2 An explicit completed recording plays once without opening the provider fleet stream
- [x] #3 Verify startup before the first request and shared snapshots in development and production
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Share the capture parser, drive currentFleet from startup, verify with controlled feeds, and document source selection.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Verified one provider connection before requests in both server modes using a controlled provider. Two real development clients received 346 trains with identical timestamps at 17:11:28.345 UTC. Recorded production playback opened no upstream fleet connections.

Reviewed completed criteria and verification recorded in 3cb513f.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
The server publishes one live or recorded feed into the shared in-memory state. Reuse the recorder parser, respect retry delays and show source and UTC time. Upstream staleness warnings remain open. Awaiting review.
<!-- SECTION:FINAL_SUMMARY:END -->
