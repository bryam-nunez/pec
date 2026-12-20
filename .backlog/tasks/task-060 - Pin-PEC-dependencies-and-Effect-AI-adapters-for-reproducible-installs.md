---
id: TASK-060
title: Pin PEC dependencies and Effect AI adapters for reproducible installs
status: In Progress
assignee:
  - '@codex'
created_date: '2026-12-20T18:27:11Z'
updated_date: '2026-12-20T18:31:48Z'
labels: []
dependencies: []
references:
  - package.json
  - pnpm-workspace.yaml
  - pnpm-lock.yaml
  - docs/railway-data.md
modified_files:
  - package.json
  - pnpm-workspace.yaml
  - pnpm-lock.yaml
  - docs/railway-data.md
ordinal: 60000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Keep current resolutions and align both provider adapters with Effect for CI.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 All direct dependencies have exact versions, including catalog entries
- [x] #2 Both provider adapters load with Effect 4.2.1 after a frozen install
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Pin existing versions and provider adapters, verify frozen install and imports, and document why PEC keeps control of railway requests.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Frozen install and both provider imports passed. Verified direct versions against installed packages. All 213 tests passed. vp check reported seven existing warnings. Commitlint passed.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Pinned dependencies and aligned both provider adapters with Effect 4.2.1. Documented local tool policy. Frozen install, provider imports and 213 tests passed.
<!-- SECTION:FINAL_SUMMARY:END -->
