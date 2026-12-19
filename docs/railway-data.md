# Shared railway requests

Use the [server service](../app/backend/ingestion/railway-data.ts) for route and stop lookups. A passenger opening a train and a chat tool investigating it can share a request. Callers supply the provider ID from the fleet, including its prefix. A display number can refer to several reports.

```ts
import { railwayData } from "@/app/backend/ingestion/railway-data";

const route = railwayData.passenger.route("ld-03153");
const itinerary = railwayData.chat.stops("c-1052S75517C2");
```

Both methods return Effects. Run them in the consuming server operation. Use the existing singleton so every caller in this process shares the same limits. The server chooses the caller type. An AI tool should never choose its own priority.

## How old is an answer?

Passenger and chat share two in-memory [caches](../app/backend/ingestion/railway-cache.ts). Each result includes `ageMs` since the last successful fetch and `stale`. When stale, show the age and explain that the refresh failed. The age describes our copy, not when the provider observed the train.

| Lookup | Fresh for | Hard cutoff from fetch | Maximum entries |
| ------ | --------- | ---------------------- | --------------- |
| Route  | 6 hours   | 12 hours               | 256             |
| Stops  | 1 minute  | 5 minutes              | 512             |

These are local defaults. Scheduled geometry changes less often than operational itineraries. The oldest stored entry leaves first at capacity. The cache rejects entries from a different Madrid calendar day. A restart clears both caches.

For example, fetch stops at 14:00. At 14:00:30 either caller can reuse them. At 14:01 the next caller waits for a refresh through the queue. If the network fails, the caller gets the old stops marked stale. At 14:05 that copy is unusable, even if the refresh began before the cutoff.

Queue overload, timeouts, network errors, HTTP 429 and server errors allow fallback. A missing or invalid response clears the previous entry. A null itinerary stays null and is never cached. A failed refresh never extends the cutoff. The next request tries again.

The cache only stores validated results. The queue still handles overlapping misses so a passenger can promote a waiting chat request. The fleet stream bypasses both caches.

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

The [provider adapter](../app/backend/ingestion/railway-provider.ts) also opens the recorder's long-lived fleet stream independently. An open stream never occupies the lookup queue. The recorder runs in its own process. The passenger panel loads stops through the server. Live server ingestion, route highlighting and AI tools remain separate work.

## What can callers trust?

- Errors distinguish a busy queue, a timeout, network failure, invalid data and a provider HTTP status. A missing route or a null stop detail cannot establish that a train was cancelled.
- A route response must match the requested ID. Each `railSections` pair describes a separate range of points, including the first index and excluding the last. Leave gaps visible. Check endpoints and stop order against the selected journey before drawing it.
- The [queue tests](../app/backend/ingestion/railway-data.test.ts) use a simulated clock. The [provider tests](../app/backend/ingestion/railway-provider.test.ts) replace HTTP responses locally. Run both with `vp test --run app/backend/ingestion`.
