---
id: TASK-001
title: Provision a detailed Spain basemap
status: In Progress
assignee:
  - '@codex'
created_date: '2026-12-16T20:32:44Z'
updated_date: '2026-12-16T20:38:38Z'
labels: []
dependencies: []
references:
  - docs/development.md
  - .gitignore
modified_files:
  - .gitignore
  - scripts/basemap.sh
  - docs/development.md
  - vite.config.ts
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Prepare a self-hosted PMTiles archive for the control center before adding MapLibre.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Measure the Spain extract with all available zoom levels.
- [x] #2 Document and verify repeatable extraction while keeping generated tiles out of Git.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Measure the highest zoom extract with the PMTiles CLI, verify coverage on a station sample and document provisioning and storage.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Build 20261216 took 3m25s and transferred 2.4 GB. Verified 2,266,710,965 bytes locally. Madrid Atocha tile 15/16048/12357 contains 64 rail features. Sampled Palma, Tenerife, Ceuta and Melilla. Invalid refresh preserved the old file. Project checks, tests and hooks passed.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Provision Spain at zooms 0–15 separately from the frontend. The archive is ignored and verified. Pending human review. Static serving and MapLibre integration follow separately.
<!-- SECTION:FINAL_SUMMARY:END -->
