---
id: TASK-052
title: Configure and verify tab-local AI providers
status: In Progress
assignee:
  - '@codex'
created_date: '2026-12-20T15:37:34Z'
updated_date: '2026-12-20T19:17:53Z'
labels: []
dependencies: []
references:
  - app/interfaces/model.ts
  - app/ui/control-center/model-settings.tsx
modified_files:
  - app/backend/runtime/model.test.ts
  - app/interfaces/model.ts
  - >-
    app/backend/operators/intelligence/effectful/settings/implementations/environment.ts
  - app/ui/control-center/use-model-settings.ts
  - app/ui/control-center/model-settings.tsx
  - README.md
ordinal: 52000
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Environment configuration tests an OpenAI-compatible provider without exposing the server token
- [x] #2 A tab can test its own OpenAI or Anthropic configuration against approved endpoints
- [x] #3 Connection checks use a fixed prompt and never transmit the draft or map data
- [x] #4 Server and tab settings require an explicit nonblank display name independent of the model ID
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Test isolation and provider contracts, then exercise the server and panel with the configured model.

Reject missing and blank labels through the shared schema. Keep tab labels independent and verify both configuration paths.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Verified required display names with missing, empty and whitespace-only inputs in server and tab requests. Chromium confirmed editing the model ID preserves the typed display name and clearing it disables chat and verification.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Require independent display names in the environment and tab configuration. Exact model IDs still go to the provider. All 236 tests passed before the Markdown increment.
<!-- SECTION:FINAL_SUMMARY:END -->
