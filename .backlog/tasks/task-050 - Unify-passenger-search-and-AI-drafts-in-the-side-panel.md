---
id: TASK-050
title: Unify passenger search and AI drafts in the side panel
status: In Progress
assignee:
  - '@codex'
created_date: '2026-12-20T15:16:46Z'
updated_date: '2026-12-20T15:23:09Z'
labels: []
dependencies: []
ordinal: 50000
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Search and AI share an accessible desktop panel and phone drawer while keeping independent input
- [x] #2 Exact train numbers beat fuzzy station matches and selection updates the map
- [x] #3 Keyboard search and journey controls work without sending AI requests
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Verify ranking and layout failures first, reuse the map commands, check desktop and phone with a recording.
<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Search and AI share one panel with independent tab-local inputs. Journey fields live under Search. Exact train numbers outrank fuzzy stations. Verified 200 tests, 12 structural rule suites, production build and desktop and mobile viewport interactions using a recording with train enrichment blocked. Seven existing Effect warnings remain.
<!-- SECTION:FINAL_SUMMARY:END -->
