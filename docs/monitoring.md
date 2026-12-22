# Application monitoring

Select the pulse icon in the header to inspect the running PEC server. Click the map icon or press Escape to return. Your map and chat stay mounted. The in-app dashboard follows the **ES** / **EN** switch. The standalone `/monitoring` page opens in English.

## Read the dashboard

The dashboard uses the same server as the map. The default standalone URLs are [Docker Compose](http://localhost:3000/monitoring) and [local development](http://localhost:5173/monitoring). If you changed the port, append `/monitoring` to the address printed at startup.

The dashboard refreshes every 30 seconds. Times use Europe/Madrid. The server combines activity across tabs in memory. Restarting clears the measurements.

| Scope                     | What changes                                                                                                 |
| ------------------------- | ------------------------------------------------------------------------------------------------------------ |
| **1h**, **6h** or **24h** | API traffic and errors, response times, model calls, reported usage, answer outcomes and stream activity     |
| **Right now**             | Active streams and answers, latest fleet timestamp, alert source status, queue size and process memory       |
| **Since server startup**  | Effect counters for outbound railway lookups, average queue and provider times, cache performance and uptime |

Active streams count connections. A visible live map typically subscribes to both fleet and notice updates. Switching tabs closes the hidden tab’s subscriptions and opens fresh ones for the visible tab. A drop in active streams alone does not establish a provider outage.

The server retains 1,440 one-minute buckets. Each chart bar covers 1, 6 or 24 minutes according to the selected window. The newest bar may be incomplete. A gap in response time means there were no requests to time. After a refresh failure, displayed readings may be stale until the next successful refresh.

## Diagnose a problem

| Symptom                         | Where to look                                                                                                                                                                                                          |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Map positions stopped changing  | Check **Connections** for the last feed update, snapshots and upstream interruptions. Browser connections and the shared upstream feed have separate lifecycles.                                                       |
| Train details feel slow         | Compare **Queue wait** with **Provider**. A long wait means the request spent time queued. A long provider duration means the external lookup itself took longer. Check retries and errors before drawing conclusions. |
| Chat is slow despite a fast API | Compare median first text with median completion. A streaming HTTP response can open before the provider generates text. Tool rounds add model calls.                                                                  |
| Errors increased                | Compare route counts and P95 response times. HTTP errors count responses with status 400 or above. A chat stream can fail after HTTP 200, so also check failed and cancelled answers.                                  |
| Usage seems low                 | Compare model calls and usage reports. Reported tokens combine input and output. Missing reports leave totals incomplete.                                                                                              |

## Measurement limits

- PEC measures the fleet, trains, stations, notices, model and chat API routes. Static files, map tiles and the dashboard's own polling are excluded. Monitoring reads existing measurements without requesting additional railway data.
- HTTP duration ends when PEC creates the response. Percentiles use histogram bucket upper bounds. The assistant measures first text and successful completion separately. Connection tests count under the model route.
- The cache hit rate is hits divided by hits plus misses for routes, stops, punctuality history and Trenalia. Serving a stale fallback after a failed refresh counts as a miss. Shared lookups count callers joining an existing job.
- Runtime memory describes the PEC process. The dashboard aggregates timing and counts without storing prompts, responses, model credentials or train identifiers.

See the [metrics collector](../app/backend/operators/monitoring/effectful/metrics/implementations/memory.ts), [Effect measurements](../app/backend/operators/railway/effectful/operations.ts) and [queue policy](railway-data.md#what-happens-during-a-burst).
