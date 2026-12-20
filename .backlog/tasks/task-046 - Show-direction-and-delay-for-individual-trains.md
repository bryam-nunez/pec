---
id: TASK-046
title: Show direction and delay for individual trains
status: In Progress
assignee:
  - '@codex'
created_date: '2026-12-20T10:47:31Z'
updated_date: '2026-12-20T10:57:09Z'
labels: []
dependencies: []
ordinal: 46000
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Single markers show direction when known and preserve delay colors
- [x] #2 Numbered clusters, selection and previews remain usable
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Use observed movement, then the live next stop with local coordinates. Verify bearings, fallback and map interaction.
<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Added delay-colored arrows using movement, reported next stop or verified onward stop. Shared the journey card's stop-order resolution and kept live endpoints authoritative. Verified clusters, hover and selection with a 345-train replay. In Chromium, a simulated 13087 at Calañas with the December 20 timetable showed 344 degrees toward El Tamujoso, delay band 1 and Jabugo as destination. Individual journey requests were blocked. All 184 tests passed. Structural scan passed. Vite+ reported five existing unstable Effect API warnings.
<!-- SECTION:FINAL_SUMMARY:END -->
