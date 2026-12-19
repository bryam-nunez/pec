# Shared railway requests

Use the [server service](../app/backend/ingestion/railway-data.ts) for route and stop lookups. A passenger opening a train and a chat tool investigating it can share a request. Callers supply the provider ID from the fleet, including its prefix. A display number can refer to several reports.

```ts
import { railwayData } from "@/app/backend/ingestion/railway-data";

const route = railwayData.passenger.route("ld-03153");
// Pass a validated TrainPosition from the current fleet.
const itinerary = railwayData.chat.itinerary(train);
```

Both methods return Effects. Run them in the consuming server operation. Use the existing singleton so every caller in this process shares the same limits. The server chooses the caller type. An AI tool should never choose its own priority.

## Resolve scheduled stops locally

Use `itinerary(train)` for passenger and chat journeys. The server reads a daily Renfe index using the observation date in Europe/Madrid. The first request loads it into memory. Subsequent requests reuse that parse until the file changes or the date switches.

- Commuter trains require an exact GTFS `tripId`. Other services use the displayed train code including leading zeros against GTFS `trip_short_name`.
- The index admits GTFS rail routes (type 2) and excludes trips sharing a vehicle block with a non-rail service on the same day. This conservative rule can exclude a rail-only portion of a mixed block. The resolver never joins legs.
- Prefer a single trip matching both endpoints exactly. Otherwise trim only when there is one candidate, each endpoint occurs once in travel order and the reported next stop occurs exactly once inside the retained section. Trimming requires a next stop. For exact matches the next stop is checked when available.
- For example, 18014 starts at Irun in the schedule. The report starts at San Sebastián, so the first three stops can be skipped. For 15914 the next stop is Cerbère, beyond the reported destination of Portbou. The resolver declines to trim.
- A match returns `scheduledFor` and ordered station names and codes. The panel labels these as scheduled. Live delays and next stops still come from the fleet. Scheduled stops alone cannot confirm actual arrivals or the track used.
- Only a known rail service with uncertain stops can use the provider cache and queue. Unknown services, missing identifiers and missing, outdated or unreadable indexes return `unverified-rail` with no stops. The provider alone cannot verify the mode of every leg. The fleet report remains visible. This rule applies to itinerary details, not to which markers the fleet displays.
- The resolver uses the observation day and does not infer previous-day overnight services. Rebuild indexes generated before rail filtering was introduced. They lack the required `railOnly` marker.

### Prepare a local timetable

Download the Renfe [commuter](https://data.renfe.com/es/dataset/horarios-cercanias) and [other services](https://data.renfe.com/dataset/horarios-de-alta-velocidad-larga-distancia-y-media-distancia) GTFS ZIPs. Data by Renfe under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The importer filters service dates and exceptions and orders stops numerically. It skips trips with incomplete or ambiguous stop records.

Run from the repository root with Python 3.11+ and system time zone data. The server itself only reads the resulting files.

```sh
python3 scripts/timetables.py /path/to/commuter.zip /path/to/other.zip
python3 -B scripts/test_timetables.py
```

By default the importer prepares seven days starting today in Madrid. Refresh manually with new archives before coverage expires or when schedules change. Each file in the Git-ignored `timetables/` directory is replaced atomically. Use the same directory in deployment. Old files remain until removed.

To reproduce the [study](passenger-journeys.md) on the original checkout, use the saved inputs.

```sh
study=recordings/journey-study-20261219
python3 scripts/timetables.py "$study/renfe.zip" "$study/ld.zip" --start 2026-12-19 --days 1
```

The 345-report check resolved 296 exact rail trips and 23 trimmed sections locally. Another 17 went to a simulated provider. Six bus trips and three mixed journeys were withheld. That gives 319 local answers out of 336 eligible reports (94.9%) for this snapshot. Each report was requested once with a cold provider cache.

## How old is a provider answer?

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

The [provider adapter](../app/backend/ingestion/railway-provider.ts) also opens long-lived fleet streams independently of journey lookups. An open stream never occupies the lookup queue. The recorder runs in its own process. The passenger panel loads stops through the server. The server opens one shared feed at startup unless a recording is selected. AI tools remain separate work.

## What can callers trust?

- Errors distinguish a busy queue, a timeout, network failure, invalid data and a provider HTTP status. A missing route or a null stop detail cannot establish that a train was cancelled.
- A route response must match the requested ID. Each `railSections` pair describes a separate range of points, including the first index and excluding the last. Leave gaps visible. Check endpoints and stop order against the selected journey before drawing it.
- The [queue tests](../app/backend/ingestion/railway-data.test.ts) use a simulated clock. The [provider tests](../app/backend/ingestion/railway-provider.test.ts) replace HTTP responses locally. Run both with `vp test --run app/backend/ingestion`.

## Selected train path

Rebuild the daily indexes with the command above to include commuter shapes. Older indexes still resolve stops. The [path resolver](../app/backend/ingestion/railway-path.ts) applies the same rail-only eligibility check as the itinerary before either lookup.

1. [Project each scheduled stop](../app/backend/ingestion/railway-alignment.ts) onto the nearest point along a shape segment within 250 m. Positions must advance strictly in travel order, including when several stations share one segment. Try both orientations and clip at the projected endpoints. The [timetable path](../app/backend/ingestion/timetable-path.ts) splits at original edges longer than 1 km before drawing solid sections. Clipping a long jump never makes it reliable.
2. Use a partial scheduled route locally when at least one usable section remains. If the stops cannot be aligned or no usable section remains, request geometry through the shared cache and queue. Check endpoints, the reported next stop when present and the entire scheduled stop sequence when available. Draw only the supplied rail sections, each from its start index up to but excluding its end index.
3. Full coverage means one section spans the journey. Separate sections or missing ends mean partial coverage. Without a trusted section the map stays clear. The stop list loads independently.

In the December 19, 2026 capture, Madrid–Barcelona (03153) has one continuous section. Murcia–Valladolid (05817) has five. The map bridges the four internal gaps with dashed straight lines. They indicate estimated connections, not the actual track or a transfer. Missing ends remain blank.

### Estimated railway links

The [link resolver](../app/backend/ingestion/railway-links.ts) looks for a railway curve only between known sections of a verified rail journey. Rebuild the daily indexes to include station coordinates from both GTFS feeds. The server reads `maps/railways.geojson` once on demand. Restart it after replacing or restoring the file. No extra provider requests are needed.

1. Match scheduled stops to timetable or provider line segments in strict order within 250 m. Consecutive sparse edges form one gap. Each scheduled stop inside the gap constrains the reconstruction. A missing schedule, missing coordinates or conflicting order keeps the straight estimates.
2. Snap each gap endpoint to the nearest overview vertex within 80 m. The graph groups vertices into latitude bands of 0.001° to limit each lookup to nearby tracks. Consider ties within 1 m and neighbouring dead ends within 20 m of a snapped dead end. This handles a small split at a station without joining unrelated lines throughout the network.
3. The [graph search](../app/backend/ingestion/railway-graph.ts) follows shared vertices in either direction without revisiting a vertex. The candidate must pass the gap’s scheduled stops in order within 250 m. Reject paths longer than 2.5 times the straight distance or 50 km, whichever is shorter. Stop at a second match. Exhausting 10,000 visits or exceeding 512 vertices also leaves the gap unresolved.

These are conservative heuristics on a simplified map. A unique candidate remains an estimate. The API keeps it in `links[i]` between `sections[i]` and `sections[i + 1]`. A null entry or missing links keeps the straight dashed line. Missing ends remain blank.

On December 19, 2026 the separately checked Manresa–Lleida service 15627 yielded a 59-point dashed link between Seguers and Calaf, about 9.9 km along the railway versus 5.3 km directly. None of the 18 gaps across eight partial routes in the earlier local study passed all checks. This small sample does not establish network-wide coverage.

### Zaragoza–Casetas example

On December 19, 2026 all 20 scheduled Zaragoza-Miraflores to Casetas trips used shape `70_C1_INV`. Utebo was about 495 m from the nearest vertex and 8 m from the line. Two consecutive jumps exceeded 1 km. Both usable sections now remain solid. The graph could not establish a unique railway connection, so one straight dashed line bridges the gap. The panel reports partial coverage and lists all six stops.

Across 231 commuter reports in the December 19 study, 31 resolved to complete local paths and 158 to partial local paths. The previous vertex check accepted 30 complete paths. Of the 158 partial paths, 85 had at least one graph estimate. These counts measure local resolution. A provider might have returned a more complete route for some of the remaining gaps.
