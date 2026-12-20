---
id: TASK-095
title: Link retrieved PEC evidence to GitHub docs and source
status: In Progress
assignee: []
created_date: '2026-12-20T20:30:47Z'
updated_date: '2026-12-20T20:33:11Z'
labels: []
dependencies: []
modified_files:
  - app/interfaces/guide-sources.ts
  - app/ui/control-center/guide-links.tsx
  - README.md
  - app/backend/operators/intelligence/pure/guide.ts
  - app/ui/control-center/answer.test.tsx
  - app/ui/control-center/answer.tsx
  - docs/railway-data.md
ordinal: 95000
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Each retrieved guide section opens its heading and related source files from an approved GitHub path.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Share a section registry, render trusted references and verify each target.
<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Verified six local headings and thirteen file references. Chromium showed four links for maps with no GitHub requests. Pending human review.
<!-- SECTION:FINAL_SUMMARY:END -->
