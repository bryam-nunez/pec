# Shared railway requests

Use the [server service](../app/backend/ingestion/railway-data.ts) for route and stop lookups. A passenger opening a train and a chat tool investigating it can share a request. Callers supply the provider ID from the fleet, including its prefix. A display number can refer to several reports.

```ts
import { railwayData } from "@/app/backend/ingestion/railway-data";

const route = railwayData.passenger.route("ld-03153");
const itinerary = railwayData.chat.stops("c-1052S75517C2");
```

Both methods return Effects. Run them in the consuming server operation. Use the existing singleton so every caller in this process shares the same limits. The server chooses the caller type. An AI tool should never choose its own priority.

## What happens during a burst?

Suppose chat is looking up 20 trains. A passenger selects one of them.

1. If its lookup is already running, both callers wait for that response. If queued, the existing job gains passenger priority. The key combines the endpoint and provider ID. Completed responses leave the queue.
2. The [queue](../app/backend/ingestion/railway-queue.ts) finishes the current call and selects among eligible jobs. With both groups waiting, passengers get up to three consecutive turns, then chat gets one. Within a group the oldest eligible job goes first.
3. If the passenger leaves, interrupt their Effect. Other listeners keep their request. Once the last listener leaves, the job is removed or the active HTTP call is interrupted.

An insertion-ordered map allows lookup, removal and priority changes by key. The worker checks the time **before** choosing a job, so chat cannot reserve future slots ahead of a passenger.

## Local defaults

| Limit    | Behavior                                                                                                                                                                        |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Capacity | 64 distinct jobs including the active call. Chat cannot add a new job at 56 or more. Identical lookups can still join.                                                          |
| Pace     | One active call. Allow at least 100 ms between starts and 200 ms between starts on the same endpoint.                                                                           |
| Timeouts | 5 seconds for one HTTP attempt. Each caller has 15 seconds including queue time.                                                                                                |
| HTTP 429 | Pause both groups for the provider's `Retry-After` seconds, defaulting to one second. Retry once within the caller's deadline. A second 429 still pauses the rest of the queue. |

These are conservative project defaults for `/route` and `/stops`. [RadarDeTrenes quotas](https://radardetrenes.com/docs) apply per IP and can differ by endpoint. Separate server processes behind one IP do not share this memory. Check endpoint quotas before adding other methods.

The [provider adapter](../app/backend/ingestion/railway-provider.ts) also opens the recorder's long-lived fleet stream independently. An open stream never occupies the lookup queue. The recorder runs in its own process. Live server ingestion, the passenger panel's route display and AI tools remain separate work.

## What can callers trust?

- Errors distinguish a busy queue, a timeout, network failure, invalid data and a provider HTTP status. A missing route or a null stop detail cannot establish that a train was cancelled.
- A route response must match the requested ID. Each `railSections` pair describes a separate range of points, including the first index and excluding the last. Leave gaps visible. Check endpoints and stop order against the selected journey before drawing it.
- The [queue tests](../app/backend/ingestion/railway-data.test.ts) use a simulated clock. The [provider tests](../app/backend/ingestion/railway-provider.test.ts) replace HTTP responses locally. Run both with `vp test --run app/backend/ingestion`.
