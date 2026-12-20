---
id: TASK-052
title: Configure and verify tab-local AI providers
status: In Progress
assignee:
  - '@codex'
created_date: '2026-12-20T15:37:34Z'
updated_date: '2026-12-20T15:42:57Z'
labels: []
dependencies: []
ordinal: 52000
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Environment configuration tests an OpenAI-compatible provider without exposing the server token
- [x] #2 A tab can test its own OpenAI or Anthropic configuration against approved endpoints
- [x] #3 Connection checks use a fixed prompt and never transmit the draft or map data
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Test isolation and provider contracts, then exercise the server and panel with the configured model.
<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Verified the OpenAI-compatible endpoint from the production panel. Anthropic and error cases use simulated responses. Checked mobile token clearing, draft preservation, build credential exclusion, 208 tests and 12 structural rule suites. Chat remains disabled. Seven existing Effect warnings remain.
<!-- SECTION:FINAL_SUMMARY:END -->
