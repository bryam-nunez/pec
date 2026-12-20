---
id: TASK-020
title: Share queued railway data requests across passengers and AI tools
status: Done
assignee:
  - '@codex'
created_date: '2026-12-19T14:54:48Z'
updated_date: '2026-12-19T23:49:34Z'
labels: []
dependencies: []
ordinal: 20000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The application and AI tools consume the same provider quotas. Give them one local backend service that owns outgoing calls so neither needs to manage queuing or rate limits.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The same typed service handles passenger and AI lookups without exposing the queue. Calls through different consumers share the provider and endpoint limits.
- [x] #2 Bound queued work and handle cancellation, failed lookups and provider throttling without blocking the live fleet stream.
- [x] #3 Use deterministic checks to demonstrate scheduling under mixed load and respect Retry-After with bounded retries.
- [x] #4 When both have eligible work, prioritize direct passenger requests over AI chat and allow waiting chat requests to make progress under sustained passenger load.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Expose typed route and stop lookups for passenger and chat callers on one process-local service. Join identical pending or active requests, use a bounded queue with passenger preference and a chat turn after three contested passenger turns. Pace globally and per endpoint, handle cancellations and Retry-After, and test with simulated time and provider responses. The existing SSE stream stays separate.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Passenger priority was confirmed during pairing. Keep admission, scheduling and throttling private to the server service. An in-memory policy coordinates one process only.

The initial direct lookups sent duplicate calls and ignored priority. A bounded map now keeps insertion order while allowing queued jobs to be promoted or removed. With both groups eligible, serve up to three passenger requests before a chat turn. The 100 ms global and 200 ms endpoint intervals, eight reserved places, timeouts and one retry are conservative local defaults. See docs/railway-data.md.

Reviewed completed criteria and verification recorded in 6f25297.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
The server exposes shared passenger and chat route and stop lookups. The recorder opens its stream independently through the same provider adapter. Simulated time verified priority, shared throttling, cancellation, overload, stalled calls and retries. Replayed 24 saved responses for 48 callers, yielding 24 HTTP attempts with 19 successes and five 404s. The 345-report capture, 67 tests, eight rule suites and both builds passed. Four new Effect HTTP stability warnings and one existing SSE warning remain. UI and AI callers are future work. Awaiting human review.
<!-- SECTION:FINAL_SUMMARY:END -->
