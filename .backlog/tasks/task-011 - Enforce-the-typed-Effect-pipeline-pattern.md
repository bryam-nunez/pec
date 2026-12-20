---
id: TASK-011
title: Enforce the typed Effect pipeline pattern
status: Done
assignee:
  - '@codex'
created_date: '2026-12-19T11:04:05Z'
updated_date: '2026-12-19T23:49:26Z'
labels: []
dependencies: []
modified_files:
  - rules/ast-grep/effect/pipeline.yaml
  - tests/rules/effect.yaml
  - app/backend/pipelines/current-fleet.ts
  - docs/rules.md
  - AGENTS.md
ordinal: 11000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Make the input, transformations and returned Effect easy to follow when learning the fleet code. Keep the existing pre-commit workflow.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 A targeted ast-grep rule checks the typed function, same input in Effect.succeed, method pipe, named constant and matching return. Blank lines are optional.
- [x] #2 Rule examples exercise accepted and rejected shapes, leaving streams, schemas and tests alone.
- [x] #3 Fleet publishing follows the convention with inline operator explanations, passes existing behavior tests and is documented.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Exercise the pattern against the old publisher and counterexamples. Use the existing YAML hooks, rewrite the publisher without changing its public behavior and verify checks before review.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
13 pipeline examples passed. The existing pre-commit ast-grep hook rejected the old publisher and accepted the rewrite in a temporary Git checkout. An identical .test.ts fixture was exempt. All 35 application tests and the full structural scan passed. Vite+ reported only the existing capture script warning.

Reviewed completed criteria and verification recorded in 00abd5c.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
The backend rule checks typed Effect pipeline declarations and matching input and return names. The fleet publisher demonstrates named steps and inline explanations. An existing Effect can flow into pipe directly. Human review covers the explanations. Pending review.
<!-- SECTION:FINAL_SUMMARY:END -->
