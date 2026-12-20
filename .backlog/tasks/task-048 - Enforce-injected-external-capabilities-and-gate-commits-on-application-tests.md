---
id: TASK-048
title: Enforce injected external capabilities and gate commits on application tests
status: In Progress
assignee:
  - '@codex'
created_date: '2026-12-20T14:38:09Z'
updated_date: '2026-12-20T14:46:17Z'
labels: []
dependencies: []
ordinal: 48000
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Railway and fleet resources use injected services selected at runtime
- [x] #2 Lint and structural checks reject misplaced I/O, state, time, provisioning and execution
- [x] #3 Application tests run before commit and production replay works
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Extract capability contracts and implementations, wire Effect services, test positive and negative cases, update the developer guide.
<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Injected railway resources, fleet state and deployment settings through Effect services. Added resource import and operation guards and an application test hook. Verified 189 tests via pre-commit, 12 structural rule suites, TypeScript, Vite+ checks, production build and two-client replay. Negative probes caught 17 forbidden imports and missing Effect requirements. Offline studies reproduced 1209/1213 commuter gaps and 117/135 long-distance gaps. Seven unstable Effect API warnings remain. Awaiting human review.
<!-- SECTION:FINAL_SUMMARY:END -->
