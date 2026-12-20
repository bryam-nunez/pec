---
id: TASK-003
title: Show mainland railway lines across zoom levels
status: Done
assignee:
  - '@codex'
created_date: '2026-12-16T21:45:19Z'
updated_date: '2026-12-19T23:49:21Z'
labels: []
dependencies: []
references:
  - scripts/basemap.sh
  - app/ui/control-center/create-map.ts
  - docs/development.md
modified_files:
  - package.json
  - pnpm-lock.yaml
  - scripts/railways.ts
  - app/ui/control-center/create-map.ts
  - scripts/basemap.sh
  - scripts/railways.test.ts
  - app/ui/control-center/railway-map.tsx
  - docs/development.md
ordinal: 3000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Derive the overview from local PMTiles. Switch to detailed tracks at zoom 11.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Provision local rail geometry with tile overlaps and non-operational tracks filtered.
- [x] #2 Verify corridors, transition, mobile and desktop rendering, asset size and local requests.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Read local zoom 11 vector tiles, clip and deduplicate railway lines into GeoJSON during provisioning. Style the overview and detailed layers consistently. Validate locally and in Chromium.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Generated 4091 polylines in about 9 seconds. Two runs produced identical bytes, 58389 unique segments and a 1.23 MB file. NGINX served 429 KB compressed. Chromium showed only the overview at 10.9 and only tracks at 11 and 14. Tested desktop, phone, zoom floor and missing overview. No external railway requests observed.

Reviewed completed criteria and verification recorded in 036ff0f.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Built an offline display layer. Found track vertices within 100 m of sampled stations in Madrid, Barcelona, Sevilla, Valencia, Bilbao and Vigo. Display coverage cannot prove rail connectivity. Checks and both builds passed. Pending human review.
<!-- SECTION:FINAL_SUMMARY:END -->
