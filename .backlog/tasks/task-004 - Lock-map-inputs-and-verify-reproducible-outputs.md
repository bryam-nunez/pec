---
id: TASK-004
title: Lock map inputs and verify reproducible outputs
status: Done
assignee:
  - '@codex'
created_date: '2026-12-16T22:04:09Z'
updated_date: '2026-12-19T23:49:21Z'
labels: []
dependencies: []
references:
  - scripts/basemap.sh
  - docs/development.md
modified_files:
  - scripts/mainland.geojson
  - scripts/basemap.sh
  - scripts/basemap.lock.json
  - docs/development.md
ordinal: 4000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Pin the Protomaps build, mainland boundaries, extraction settings and file checksums so refreshes are explicit.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Default provisioning reads a committed lock and boundary snapshot.
- [x] #2 Detect drift and refuse to install a mismatched rebuild. Document verification, recovery and upgrades.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Commit the exact mainland polygon and build metadata. Check version and SHA-256 before publishing, provide offline verification and explicit updates, test against a fresh extraction and corrupted inputs.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
A clean extraction from the pinned 20261216 source produced the same railway GeoJSON. Repeated merges matched byte for byte. The previous experimental archive had 15 fewer references to an ocean tile, with identical tile payloads. Verified SHA-256 for both clean outputs. Isolated fixtures rejected boundary, build and output drift and preserved installed data.

Reviewed completed criteria and verification recorded in 036ff0f.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Default downloads use the locked mainland snapshot and PMTiles version. Offline verify also checks backup directories. Explicit update refreshes both inputs and checksums. Retain the verified pair outside the checkout for expired source builds. Pending human review.
<!-- SECTION:FINAL_SUMMARY:END -->
