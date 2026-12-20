---
id: TASK-107
title: Include PEC's declared MIT license in the repository and image
status: In Progress
assignee: []
created_date: '2026-12-20T22:22:11Z'
updated_date: '2026-12-20T22:24:24Z'
labels: []
dependencies: []
modified_files:
  - LICENSE
  - README.md
  - .dockerignore
  - Dockerfile
ordinal: 107000
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Add the MIT license declared by package.json, link it from the README and include it in the runtime image.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Use the existing SPDX identifier and the project contributors as copyright holders. Check the Docker context and image copy.
<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Matched the existing MIT identifier, added the contributor notice and included LICENSE in the Docker context and final runtime stage. Pending review.
<!-- SECTION:FINAL_SUMMARY:END -->
