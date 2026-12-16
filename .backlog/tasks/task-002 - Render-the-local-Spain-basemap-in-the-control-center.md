---
id: TASK-002
title: Render the local Spain basemap in the control center
status: In Progress
assignee:
  - '@codex'
created_date: '2026-12-16T20:43:27Z'
updated_date: '2026-12-16T21:11:16Z'
labels: []
dependencies: []
references:
  - app/ui/control-center/control-center.tsx
  - docs/development.md
  - scripts/basemap.sh
modified_files:
  - package.json
  - pnpm-lock.yaml
  - app/ui/control-center/create-map.ts
  - app/ui/control-center/railway-map.tsx
  - app/ui/control-center/control-center.tsx
  - docs/development.md
  - scripts/basemap.sh
ordinal: 2000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Connect MapLibre to the verified archive for interactive pan and zoom.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Render a readable local basemap with attribution and navigation.
- [x] #2 Verify partial reads and handle missing map data.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Use a client map component, PMTiles protocol and local labels. Verify range serving, layout, zoom and missing data in browser.

Retain the surrounding region through zoom 8 and merge it with detailed Spain tiles at zooms 9–15. Verify the wide viewport.

Focus navigation on mainland Spain. Fit the zoom floor to the current panel and exclude non-mainland regions from detailed extraction while retaining neighbouring geography in the overview.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Chromium verified desktop and phone layouts, zoom, labels and attribution. Missing archive showed fallback. NGINX returned HTTP 206 for all six initial reads and six zoom reads. Vinext immutable assets sometimes returned HTTP 200 instead.

Verified the zoom-out stop, zoom in and return at widths 1910, 390 and 1280 in Chromium. Atlantic tiles now cover the reported grey strip. Verified 2.19 GB archive with 15 mainland regions for detail. Camera limits use an approximate outline.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
The interactive map opens at the mainland zoom limit and keeps surrounding geography visible. Detailed tiles exclude islands and the two autonomous cities. Pending human review.
<!-- SECTION:FINAL_SUMMARY:END -->
