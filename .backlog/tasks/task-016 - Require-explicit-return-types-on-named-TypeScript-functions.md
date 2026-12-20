---
id: TASK-016
title: Require explicit return types on named TypeScript functions
status: Done
assignee:
  - '@codex'
created_date: '2026-12-19T13:50:01Z'
updated_date: '2026-12-19T23:49:30Z'
labels: []
dependencies: []
ordinal: 16000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Make inputs and outputs visible across PEC while keeping anonymous inline callbacks concise.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Named functions, named arrows and methods require explicit return types in TypeScript and TSX. Inline anonymous callbacks keep inference.
- [x] #2 The commit gate rejects missing return types. The existing project satisfies the rule and the documentation explains it.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Probe the installed rule on examples, configure existing tools, annotate the reported functions without changing runtime behavior, and verify both passing and failing examples plus the full checks.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Oxlint initially reported 50 missing annotations, including functions returning functions. The installed version allows named callback expressions and object methods when their calling context supplies a type. Added TS and TSX ast-grep examples and extended the existing hook to check TSX. Both hooks rejected unannotated examples and passed their annotated equivalents with the inline anonymous callbacks untouched.

Reviewed completed criteria and verification recorded in 0b191e5.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Enabled explicit return types across the existing TypeScript code, including the pending hover feature. All 22 changed TypeScript source files emitted equivalent JavaScript after formatting. The 49 tests, eight structural suites and both builds passed. The existing unstable SSE parser warning remains. Awaiting human review.
<!-- SECTION:FINAL_SUMMARY:END -->
