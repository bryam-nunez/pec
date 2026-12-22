# Shared railway requests

**SSE defines the journey. Other sources enrich it.** Keep the live train, endpoints, next stop, position and delay even if every lookup fails. The [passenger runtime](../app/backend/runtime/railway.ts) injects access to the shared fleet and queue into [the journey pipeline](../app/backend/pipelines/read-journey.ts).

```ts
import { passengerJourney } from "@/app/backend/runtime/railway";

const journey = await passengerJourney(id, "path", request.signal);
```

A missing train returns `undefined`. A live train returns `{ live, path }` or `{ live, itinerary }`. The optional evidence can be null. An itinerary with `detail: null` has no usable stops. The [railway service](../app/backend/operators/railway/effectful/railway-data.ts) gives passenger and chat callers distinct priorities on the same queue and caches. The passenger endpoint always uses passenger priority.

## Live fleet and selected journeys

The [fleet runtime](../app/backend/runtime/fleet-source.ts) opens one RadarDeTrenes `/api/v1/fleet/stream?type=all` subscription per live server process. The [parser](../app/backend/operators/ingestion/pure/fleet-parser.ts) reads fleet events, normalizes timestamps to UTC and treats blank station codes as missing. Each accepted snapshot replaces the process’s current report in an Effect `SubscriptionRef`.

Each visible tab subscribes to [`GET /api/fleet`](../app/api/fleet/route.ts). It receives the current state immediately and subsequent changes. Hidden tabs close the fleet and notice streams. On return they receive the latest state without replaying missed events. Each viewer keeps their own filters, selections and conversation.

| SSE data                              | Meaning                                                                          |
| ------------------------------------- | -------------------------------------------------------------------------------- |
| `null`                                | Waiting for the first report                                                     |
| Snapshot with an empty `trains` array | A valid report containing zero trains                                            |
| `"unavailable"`                       | Feed interrupted. PEC clears the live report and delay trend while reconnecting. |

The upstream connection times out after 90 seconds without a complete fleet snapshot. Reconnect waits start at five seconds and double up to a minute. A longer provider retry interval can extend the wait. In [recording mode](development.md#replay-a-recording-offline), one completed NDJSON file supplies the shared snapshots at their recorded intervals. A late subscriber joins the current playback position.

Selecting a train starts independent requests to `GET /api/trains/{id}?view=stops` and `?view=path`. The [journey key](../app/interfaces/journey.ts) includes the provider ID, type, public number, trip ID, endpoint codes, next station code and Madrid service day. Position and delay updates alone keep the evidence. The server rechecks the train after the lookup and returns HTTP 404 if it has left the fleet. A changed journey gets the latest report with the old evidence removed.

The [browser](../app/ui/control-center/use-journey.ts) cancels obsolete requests and checks the key again. While the selection remains open, it refreshes stops and retries missing paths after 60 seconds. A successful path, including a partial one, stays until the key changes or the selection closes. The map always takes position and delay from the fleet stream.

## Resolve scheduled stops locally

The server reads a daily Renfe index using the observation date in Europe/Madrid. The first request loads it into memory. Subsequent requests reuse that parse until the file changes or the date switches.

- Commuter trains require an exact GTFS `tripId`. Other services use the displayed train code including leading zeros against GTFS `trip_short_name`.
- The index admits GTFS rail routes (type 2) and excludes trips sharing a vehicle block with a non-rail service on the same day. This conservative rule can exclude a rail-only portion of a mixed block. The resolver never joins legs.
- Within one service day and train key, count identical lists of station codes as one itinerary. Order and repeated visits matter. This establishes the stop list only. It does not choose a departure time or a track.
- Prefer a single distinct itinerary matching both endpoints exactly. Otherwise trim only when there is one candidate, each endpoint occurs once in travel order and the reported next stop occurs exactly once inside the retained section. Trimming requires a next stop. For exact matches the next stop is checked when available.
- For example, 18014 starts at Irun in the schedule. The report starts at San Sebastián, so the first three stops can be skipped. For 15914 the next stop is Cerbère, beyond the reported destination of Portbou. The resolver declines to trim.
- If the full journey cannot be established, one distinct commuter schedule with the exact trip ID can support a prefix or suffix. Match the first stop to the live origin or the last to the live destination. Require a distinct, unique next stop in travel order and the opposite endpoint outside the section. Mark the scheduled itinerary with `coverage` and its path as partial, even for one continuous line. For 27644 the timetable ends at Madrid-Chamartín. Guadalajara remains the live destination. Never extrapolate the missing end.
- Check provider stops against the current train number, reported endpoints, first and last stops and next station on every use, including cache hits. Discard conflicting detail. Provider geometry must agree with the entire selected schedule when available, otherwise both live endpoints, and include the reported next station when present.
- A match returns `scheduledFor` and ordered station names and codes. The panel labels these as scheduled. Live delays and next stops still come from the fleet. Scheduled stops alone cannot confirm actual arrivals or the track used.
- Only a known rail service with uncertain stops can use the provider cache and queue. Unknown services, missing identifiers and missing, outdated or unreadable indexes return `unverified-rail` with no stops. The provider alone cannot verify the mode of every leg. The fleet report remains visible. This rule applies to itinerary details, not to which markers the fleet displays.
- The resolver uses the observation day and does not infer previous-day overnight services. Rebuild indexes generated before rail filtering was introduced. They lack the required `railOnly` marker.

### Prepare a local timetable

[Docker Compose](containers.md) runs [setup](../scripts/setup-data.sh) automatically. For a [local installation](development.md#local-installation), run `sh scripts/setup-data.sh` from the repository root. Both paths check the current Madrid service date and reuse a valid index. When coverage expires, rerun setup locally or use `docker compose run --rm setup`. Use the manual import below for specific dates, saved feeds or a refresh before expiry.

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

An earlier rail-only pass over the [345-report sample](passenger-journeys.md#which-journeys-matched) resolved 297 exact stop lists and 23 trimmed sections locally. This includes 00530, which had two identical stop lists. Another 16 required the provider. Six bus trips and three mixed journeys were withheld. That gives 320 local answers out of 336 eligible reports (95.2%) for this snapshot before support for partial commuter schedules. The exploratory direct matches included services that the rail-only pass excluded. Neither count measures complete track coverage.

## How does the assistant access railway data?

PEC keeps control of outbound railway requests. The model can call 22 PEC tools and two tools for [Trenalia lookups](#trenalia-lookups). The server validates their parameters.

- `set_map_view` replaces filters with any single delay band, all late trains or all trains. Reset also restores layer visibility.
- `configure_map` sends up to 24 choices in a single batch. Replace starts fresh, refine replaces only specified fields, add includes alternatives, and remove deselects listed choices. The browser resolves service, line, endpoints, station and layer names locally. A missing or ambiguous choice leaves the batch unapplied.
- `inspect_map` displays current filters, layer visibility or up to 30 available values in this tab. The browser supplies the result. Like other visible replies it can appear in the next question’s history.
- `get_delay_alerts` groups trains more than 15 minutes late by the exact next station code. It shows at most ten groups of two or more, each with up to five examples. Missing codes are counted separately. The threshold follows the map’s red delay band. A shared next stop does not prove a common cause.
- `search_railway` looks up stations in the local timetable and public services in the latest fleet. Each page contains up to ten of each. The model receives public labels, service numbers and station codes. A matching destination or next stop does not establish proximity.
- “Madrid central station” offers the available Madrid-Chamartín, Atocha Cercanías and Puerta de Atocha entries from the local catalog. Selecting one resumes the query with the station code. Plain “Madrid” still uses Atocha.
- `rank_trains` compares the entire current fleet by straight-line distance from the same reference points as nearby searches. It returns up to ten nearest or furthest trains without changing the map. Each distance result keeps its exact fleet ID in the browser tab. Selecting a result rechecks the ID and number against the latest snapshot. If it has disappeared, another service with the same number cannot replace it. The model receives only the public text of earlier answers.
- `get_punctuality` asks the [RadarDeTrenes API](https://radardetrenes.com/openapi.json) for Renfe network departures over 7, 30 or 90 completed days. “Last month” defaults to 30 days. The report includes dates, coverage and provider punctuality thresholds. These differ from the live map’s delay colors. This historical query remains independent of any fleet recording. The shared queue handles lookups and successful reports expire after 15 minutes or at Madrid midnight. Empty and invalid responses are unavailable.
- `nearby_trains` replaces train filters with a radius of 1–100 km (default 25). Madrid uses Atocha. Other cities use the mean of nearby same-city stations or a unique station match. With `lateOnly: true`, the result and the map also require a reported delay above zero. Each new position is checked against the active filters. The initial reply counts all matches at that moment and lists up to ten nearest trains. Retry the question to refresh the count.
- `select_train` opens a public number in the sending tab. A duplicate requires a unique visible match. A unique hidden train clears incompatible filters.
- `get_delay_trend` reads the last snapshot per feed minute for up to 60 minutes. Only totals, late and missing counts, worst delay and timestamps survive between snapshots. Gaps remain missing and disconnection clears the window.
- `analyze_notices` counts recurring terms and repeated station IDs over the entire active Renfe feed. Topics overlap and some messages may not match the multilingual keyword list. The answer can cite example notice IDs. Counts describe current notices and cannot establish causes or changes over time.
- `get_selected_notice` rechecks the ID attached by the sending tab against the same active feed. The provider receives only the matching notice, with the original text. An expired ID cannot select another message.
- `get_notices` uses the shared queue and caches the [Renfe Cercanías feed](https://data.renfe.com/es/dataset/incidencias-avisos) for 20 seconds. PEC evaluates active periods at the feed timestamp and returns up to eight matching excerpts (Renfe, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)). It rejects timestamps over two minutes old or over 30 seconds ahead. Recordings never query current notices.
- `get_procedure` retrieves local summaries of [Renfe delay claims](https://www.renfe.com/es/es/ayuda/compromiso-puntualidad) and [Adif Acerca assistance](https://www.renfe.com/es/es/viajar/informacion-util/servicio-de-asistencia/que-es), reviewed on 20 December 2026. Recheck both before updating the summaries.
- `search_guide` ranks paragraphs from six sections of this file using English keyword overlap and a phrase bonus. The application bundles the source at build time. The [local registry](../app/interfaces/guide-sources.ts) maps each heading to implementation files. Only those reviewed paths become links on the upstream main branch. GitHub receives no retrieval requests. It returns up to three excerpts to the provider and lists the retrieved sections below the answer. These references identify available evidence and cannot verify each model claim. It cannot choose a URL, bypass the cache, force a refresh or raise its priority.

| Question                                      | Tool                       | Limits                                                                                                                                   |
| --------------------------------------------- | -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Where is 05668?                               | `find_train`               | Exact public number, including leading zeroes. Shows up to ten matches with next stops.                                                  |
| Is my line delayed?                           | `get_line_delays`          | One attached line label across all regions.                                                                                              |
| How many trains are over 30 minutes late?     | `get_delay_distribution`   | Same bands as the map, across the full fleet.                                                                                            |
| Which destinations have multiple late trains? | `get_delayed_destinations` | At least two positive delays per destination code. Top ten groups. Missing codes counted separately. No inference about cause or trends. |

[`get_train_delays`](../app/backend/operators/intelligence/effectful/passenger-tools.ts) takes no parameters. Its [handler](../app/backend/runtime/fleet-questions.ts) reads the same in-memory fleet as the map. This requires no extra railway request. The [summary](../app/backend/operators/intelligence/pure/train-delays.ts) counts every positive delay, reports missing delays separately and lists at most ten trains by descending delay. For example, delays of 17, 3, 0 and unknown give two late trains and one unknown. A disconnected feed returns an unavailable status. A valid snapshot with no trains reports zero.

`get_station_trains` matches the attached station code against live next-stop reports. It returns a count and at most ten examples in feed order. Zero matches and an unavailable feed are distinct. It makes no railway requests.

`get_selected_train` resolves the attached train by exact ID and rechecks the fleet after looking up stops. An expired ID cannot fall back to another service with the same number. Missing evidence leaves the live train intact. Stop lists indicate schedule coverage or provider age and staleness. Results flag truncation after 60 stops.

The train tool uses [`railwayData.chat.journey`](../app/backend/runtime/railway.ts). PEC checks local data first. When a provider lookup is necessary, the shared cache and queue handle reuse, duplicate requests, passenger priority and rate limits. The model provider connection is separate from this railway queue.

### Trenalia lookups

Try **“Are there active collision alerts, and what happened after recent ones?”** or **“Which incidents affected the most trains in the last seven days?”**

1. `discover_trenalia` ranks English keywords against the [local registry](../app/backend/operators/railway/pure/trenalia.ts). The model sees at most four matches per search. The registry contains 30 approved capabilities, including incident impact, weather risks, station boards, rolling stock reliability and scheduled connections. Discovery grants access for this answer only. New upstream tools require local review.
2. `call_trenalia` accepts a discovered name and a list of field/value pairs. PEC rejects duplicate fields, unknown parameters and invalid codes or periods. PEC sends only approved railway arguments, the requested tool name and protocol metadata. Free-text searches, conversations and model credentials stay out of MCP requests. PEC requests English data even when the assistant answers in Spanish. Recording mode blocks live requests.
3. Identical lookups share a queue job. Successful evidence stays in a 128-entry memory cache for up to 30 seconds. Monitor railway queue wait, provider latency, failures and cache hits in the application dashboard. Each MCP job counts as one provider attempt across its protocol exchanges.
4. On a miss, the [Effect client](../app/backend/operators/railway/effectful/provider/implementations/trenalia.ts) contacts only [Trenalia](https://trenalia.org/api) at `https://trenalia.org/mcp`. It checks the current catalog for the approved name and an explicit read-only hint before calling. The transport rejects redirects. PEC spaces starts by three seconds and applies a 429 cooldown to Trenalia. The five-second attempt budget includes initialization, discovery and execution.

The server rejects errors, disabled or demo responses and results missing attribution. It forwards structured evidence and attribution to the configured model. Evidence over 8,500 serialized characters is sampled and marked partial. An unavailable response means unknown. A missing entry in a sample cannot establish absence. The live fleet still defines journeys and official Renfe notices remain independent.

The collision lookup requests five recent results and requires both active and past lists. Collision alerts are proximity estimates. Keep active alerts separate from recent history and the automatic review three hours later. A published incident nearby does not prove a collision. A review without indications cannot establish safety. These estimates are unsuitable for operational decisions.

## How old is a provider answer?

For route and stop lookups, passengers and chat share two in-memory [caches](../app/backend/operators/railway/effectful/cache/implementations/memory.ts). Each cache read includes `ageMs` since the last successful fetch and a `stale` flag. The train panel shows the age at load for stale paths or stops. The age describes our copy, not when the provider observed the train.

| Lookup | Fresh for | Hard cutoff from fetch | Maximum entries |
| ------ | --------- | ---------------------- | --------------- |
| Route  | 6 hours   | 12 hours               | 256             |
| Stops  | 1 minute  | 5 minutes              | 512             |

These are local defaults. Scheduled geometry changes less often than operational itineraries. The oldest stored entry leaves first at capacity. The cache rejects entries from a different Madrid calendar day. A restart clears both caches.

For example, fetch stops at 14:00. At 14:00:30 either caller can reuse them. At 14:01 the next caller waits for a refresh through the queue. If the network fails, the caller gets the old stops marked stale. At 14:05 that copy is unusable, even if the refresh began before the cutoff.

Queue overload, timeouts, network errors, HTTP 429 and server errors allow fallback. A missing or invalid response clears the previous entry. A null itinerary stays null and is never cached. A failed refresh never extends the cutoff. The next request tries again.

The cache only stores validated results. The queue still handles overlapping misses so a passenger can promote a waiting chat request. The fleet stream bypasses both caches.

## What happens during a burst?

Suppose several chat requests are waiting for stop lists. A passenger selects one of those trains.

1. If its lookup is already running, both callers wait for that response. If queued, the existing job gains passenger priority. For stops and routes, the key combines the endpoint and provider ID. Other jobs use the history window, shared notice feed or canonical Trenalia arguments. Completed responses leave the queue.
2. The [queue](../app/backend/operators/railway/effectful/queue/implementations/memory.ts) finishes the current call and selects among eligible jobs. With both groups waiting, passengers get up to three consecutive turns, then chat gets one. Within a group the oldest eligible job goes first.
3. If the passenger leaves, interrupt their Effect. Other listeners keep their request. Once the last listener leaves, the job is removed or the active HTTP call is interrupted.

An insertion-ordered map allows lookup, removal and priority changes by key. The worker checks the time **before** choosing a job, so chat cannot reserve future slots ahead of a passenger.

## Local defaults

| Limit    | Behavior                                                                                                                                                                                                                               |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Capacity | 64 distinct jobs including the active call. Chat cannot add a new job at 56 or more. Identical lookups can still join.                                                                                                                 |
| Pace     | One active job. Allow at least 100 ms between starts globally. Within each endpoint, wait 200 ms for routes or stops, 1 s for punctuality, 3 s for Trenalia and 20 s for Renfe notices.                                                |
| Timeouts | 5 seconds for one job attempt, including all MCP exchanges when applicable. Each caller has 15 seconds including queue time.                                                                                                           |
| HTTP 429 | For ordinary HTTP lookups, pause the queue for the reported retry interval, defaulting to 1 s. Trenalia pauses only its own jobs, defaulting to 3 s. Retry once within the caller’s deadline. A second 429 still applies the cooldown. |

These are process-local queue defaults. They limit job starts. One MCP job can involve several HTTP requests. [RadarDeTrenes quotas](https://radardetrenes.com/docs) apply per IP and can differ by endpoint. Separate server processes behind one IP do not share this memory. Check endpoint quotas before adding other methods.

The [provider adapter](../app/backend/operators/railway/effectful/provider/implementations/http.ts) also opens long-lived fleet streams independently of journey lookups. An open stream never occupies the lookup queue. The recorder runs in its own process. The passenger panel loads stops through the server. The server opens one shared feed at startup unless a recording is selected.

## What can callers trust?

- Errors distinguish a busy queue, a timeout, network failure, invalid data and a provider HTTP status. A missing route or a null stop detail cannot establish that a train was cancelled.
- A route response must match the requested ID. Each `railSections` pair describes a separate range of points, including the first index and excluding the last. Leave gaps visible. Check endpoints and stop order against the selected journey before drawing it.
- The [queue tests](../app/backend/operators/railway/effectful/railway-data.test.ts) use a simulated clock. The [provider tests](../app/backend/operators/railway/effectful/railway-provider.test.ts) replace HTTP responses locally. Run both with `vp test --run app/backend/operators/railway`.

## Selected train path

Rebuild the daily indexes with the command above to include commuter shapes. Older indexes still resolve stops. The [path resolver](../app/backend/operators/railway/effectful/railway-path.ts) applies the same rail-only eligibility check as the itinerary before either lookup.

1. [Project each scheduled stop](../app/backend/operators/railway/pure/railway-alignment.ts) onto the nearest point along a shape segment within 250 m. Positions must advance strictly in travel order, including when several stations share one segment. Try both orientations and clip at the projected endpoints. The [timetable path](../app/backend/operators/railway/effectful/timetable-path.ts) splits at original edges longer than 1 km before drawing solid sections. Clipping a long jump never makes it reliable.
2. Use a partial scheduled route locally when at least one usable section remains. If the stops cannot be aligned or no usable section remains, request geometry through the shared cache and queue. Check endpoints, the reported next stop when present and the entire scheduled stop sequence when available. Draw only the supplied rail sections, each from its start index up to but excluding its end index.
3. Full coverage requires one continuous section and no known missing end of the journey. A scheduled prefix or suffix always remains partial. Separate sections or missing ends mean partial coverage. Without a trusted section the map stays clear. The stop list loads independently.

In the December 19, 2026 capture, Madrid–Barcelona (03153) has one continuous section. Murcia–Valladolid (05817) has five. Two gaps follow railway estimates and two remain straight. All four estimates are dashed. Missing ends remain blank.

### Estimated railway links

The [link resolver](../app/backend/operators/railway/effectful/railway-links.ts) looks for a railway curve only between known sections of a verified rail journey. Rebuild the daily indexes to include station coordinates from both GTFS feeds. The server loads each [local railway layer](development.md#railway-layers) once on demand. Restart it after replacing or restoring a file. No extra provider requests are needed.

1. Match scheduled stops to timetable or provider line segments in strict order within 250 m. Consecutive sparse edges form one gap. Each scheduled stop inside the gap constrains the reconstruction. If the timetable alone cannot determine a unique journey, the complete provider stop sequence must appear consecutively in a single verified rail trip. For a known long-distance rail service without a resolved schedule, another long-distance trip on the same day may corroborate the entire stop sequence, including both endpoints and repeated stops. A partial match on another service never qualifies. This check is only for map links. It never authorizes a new itinerary. If a scheduled pin is missing or off the route, try the same stop’s provider coordinates within 250 m. Check the resulting stop order again. Missing evidence or a conflicting order keeps the straight estimates.
2. [Project each endpoint](../app/backend/operators/railway/pure/railway-anchors.ts) onto a track segment within 80 m. The index covers every latitude band the segment crosses. Consider near ties within 1 m or 25% of the nearest distance, whichever is greater. Nearby dead ends can also qualify when both the projection and the split are within 20 m of a track end. Split edges only for this search. Crossing tracks remain separate unless the original graph connects them.
3. The [graph search](../app/backend/operators/railway/pure/railway-graph.ts) follows shared vertices in either direction without revisiting a vertex. Each candidate must pass the gap’s scheduled stops in order within 250 m and stay within 2.5 times the straight distance, including endpoint offsets. There is no fixed distance ceiling. If the search needs more than 10,000 visits, 512 vertices per path or 32 matching paths, keep the straight fallback.
4. [Check direction](../app/backend/operators/railway/pure/railway-direction.ts) at entry, each bend and exit. Ignore the short offset between a gap endpoint and its projected track. Reject turns of 150° or more unless a scheduled stop in the gap is within 250 m of the turn. At a join, a nearby stop on the adjoining known segment also qualifies.
5. [Rank eligible paths](../app/backend/operators/railway/pure/railway-corridor.ts) on both commuter and long-distance journeys. Add track length, endpoint offsets, distances to scheduled stops and a penalty for sharp joins. Each join adds 15 m times one minus the cosine of its turn angle. A lead over 5 m wins even if the tracks separate widely. The 5 m margin is a heuristic for small differences in map geometry. Compare only paths within 5 m of the best score, checking every pair at equal fractions of distance travelled at every bend. If these contenders stay within 15 m, use the lowest score. Otherwise the search is ambiguous. All reconstructed links remain dashed.
6. If the overview is missing or finds no eligible path, repeat the search on the zoom 13 layer. For provider routes, also retry an ambiguous overview on that more detailed layer. An exhausted overview search still stops immediately. First consider parallel tracks within 15 m of each endpoint along with the near ties. If there is still no path, try the nearest points on other tracks within the original 80 m limit. Reject unsupported U-turns as soon as they appear so dead ends cannot consume the entire search budget. An ambiguous provider result at zoom 13 gets one more comparison on zoom 14 mainline tracks. Unfinished searches stay unresolved.
7. For provider gaps with a missing mainline endpoint and no overview match, try the northern narrow-gauge graph at zoom 14. Both endpoints and the entire connecting path must match that graph. A crossing cannot connect the two networks.
8. A timetable shape can drift away from mapped track near a tunnel. If the gap contains a scheduled stop and an endpoint is off the map, walk back to a mapped point within 32 vertices and 2 km per side. Keep at least one original edge on each side. Recheck all stops in the expanded gap. Replace the displaced points with a dashed estimate only on success. Provider sections never move.
9. When a provider gap has no eligible track, recheck its approach for a short reversal along the same segment. Inspect up to ten points per side. The tail must turn at least 150°, stay within 250 m of travelled length, and be at most 5% longer than a straight line. The join must project inside the preceding segment within 15 m. Retry with the earlier direction while keeping the original endpoints and every scheduled stop.

The API keeps the estimate in `links[i]` between `sections[i]` and `sections[i + 1]`. A null entry or missing links keeps the straight dashed line. Missing ends remain blank.

For a provider route with verified stop codes, a terminal that fails the 250 m check can match its corresponding geometry endpoint within 500 m. Intermediate stops retain the 250 m limit. The December timetable places Medina del Campo AV (08240) at the conventional station. Only that code with the exact erroneous coordinate pair uses the [AV station location](https://www.wikidata.org/wiki/Q24568348). A corrected feed bypasses the substitution.

### December 19 route checks

Madrid–Cádiz (02164) has two gaps. The best of four overview candidates near Lebrija leads by 6.7 m of score. It spans 38.1 km. The other estimate spans 12.5 km.

Madrid–Salamanca (04909) runs via Segovia and Medina del Campo AV. The Chamartín platform endpoint lies 361 m from the timetable pin. With both station checks applied, the two estimates follow 17.4 and 21.4 km of mapped railway. Both journeys remain partial because the provider leaves gaps.

Madrid–Salamanca (18909) has a 19.3 km gap at Ávila. The detailed layer retains a junction missing from the overview. The dashed estimate follows 31.0 km of track through 390 points. The two provider sections are unchanged.

Valencia–Cartagena (01463) has a 13.0 km gap after Murcia. The overview lacks a small railway bridge present in the detailed layer. Rejecting two routes that double back leaves a 23.1 km dashed estimate following the bridge. Another 2.5 km gap near Murcia follows the tracks. Two gaps near Alicante stay straight.

Zafra–Madrid (17907) and Madrid–Badajoz (00192) both follow about 56.7 km of track between Cáceres and Monfragüe. The two timetable records for 00192 agree on all 11 stops. Its 6.1 km estimate near Mérida permits a reversal because the scheduled platform projects onto the preceding segment, 66 m from the turn. Seguers–Calaf on 15627 still follows the railway bend.

Across the original eight saved partial provider routes, 7 of 18 gaps have railway estimates. Including 15627, 17907, 00192, 01463 and 18909 gives 19 of 33. This measures provider geometry separately from the timetable-first choice the application makes.

### Zaragoza–Casetas example

On December 19, 2026 all 20 scheduled Zaragoza-Miraflores to Casetas trips used shape `70_C1_INV`. Utebo was about 495 m from the nearest vertex and 8 m from the line. Two consecutive jumps exceeded 1 km. Both usable sections remain solid. The detailed layer supplies a 9.3 km dashed estimate. The panel reports partial coverage and lists all six stops.

### Reproduce the commuter coverage check

The original [study](passenger-journeys.md) includes 231 commuter reports. Of these, 31 have continuous local paths, 166 have partial paths and 34 have no local geometry. Eight partial schedules add 37 internal gaps, all with estimated links. Count these separately from the original sample for comparison. The 1,213 internal gaps include repeated journeys and exclude missing ends and the separate Zaragoza example.

The graph supplies **1,209 of 1,213 estimates (99.67%)**. Ranking recovered five R11 gaps and left all 1,204 previous links unchanged. Four C3 gaps remain unresolved. The separate narrow-gauge fallback currently applies only to provider routes. This measures gap coverage. It cannot establish which track a train actually used.

With the original Git-ignored fleet sample, December 19 timetable and both railway layers installed, run the [offline check](../scripts/check-railway-coverage.ts) from the project root.

```sh
vp node scripts/check-railway-coverage.ts
```

The check lists unresolved reports. It requires exactly 231 commuter reports and 1,213 original gaps, at least 1,209 estimates, at least 197 reports with local geometry and at least eight partial itineraries. It makes no provider requests.

### Reproduce the long-distance coverage check

Run `vpx ./scripts/check-long-distance.ts` offline with the December 19 timetable and all four railway layers. The [check](../scripts/check-long-distance.ts) reads the Git-ignored `recordings/ld-study-20261219/` snapshot, its saved route responses and the original list of resolved gap IDs. These files are local to the study checkout. The check makes no provider requests.

At 20:45:48 UTC the provider classified 108 trains as long-distance. One had no verified rail trip. Of 107 lookups, 21 returned HTTP 404. Three of the 86 saved responses conflicted with the scheduled route. Across all 108 live reports, 21 paths were continuous, 62 partial and 25 unavailable. The 83 matched paths had 135 internal gaps. This denominator includes unresolved gaps and excludes unavailable journeys and missing ends.

| Long-distance check                             | Gaps following mapped rail |
| ----------------------------------------------- | -------------------------: |
| Before ranking distinct paths                   |            87/135 (64.44%) |
| Rank before checking near ties                  |           102/135 (75.56%) |
| Confirm complete stop sequences across services |           108/135 (80.00%) |
| Recognize retraced provider segments            |           114/135 (84.44%) |
| Resolve near ties on finer mainline tiles       |           117/135 (86.67%) |

The last three steps left all 102 previously estimated links unchanged. Journeys without an unresolved internal gap rose from 62 to 70 of 83. For example, 08575 and 17505 share the same 28 reported and scheduled stops in order. This corroborates six estimated links for 08575 without assigning it the departure times or identity of 17505.

The check requires all 70 original study gap IDs and at least 117 estimates. Eighteen gaps remain, including disconnected tracks and two boundaries with coincident endpoints on 71813 and 71832. A zero-length boundary earns no estimate. This measures the availability of estimates on one sample. It cannot verify the track actually used.

## Station boards

Rebuild existing indexes with the importer above to include times. Older indexes still provide routes and station names. A missing board shows an unavailable message. The importer keeps stop order, suppresses prohibited pickups and drop-offs, and preserves GTFS hours after midnight.

- `GET /api/stations?date=2026-12-19` lists rail stations and available coordinates. The map adds `&view=map` to include the day’s ordered station codes per trip in that same request. This lets the browser estimate onward directions without fetching individual journeys, track shapes or departure times.
- Append `&code=17000` for the station’s calls on that service day. The server reads the same daily index as the journey resolver. It makes no provider request.

The board starts at the fleet snapshot time in Madrid, or the current Madrid time while waiting. The whole-day view includes earlier calls. Times are scheduled. An overnight call shows its day offset on the originating service day. The board does not merge adjacent days or predict arrival times.

A live link requires one timetable variant and one matching report for the service day, trip identifier and endpoints. A reported next station must also occur on that route. A separate list shows trains reporting this station as their next stop, even when their schedule cannot be matched. The board covers the station independently of map filters. Missing or conflicting schedule evidence never removes a train from SSE.

Open **Train stops** (**Paradas**) in the filter panel. Search by station name or code, then choose a match or press Enter to open its board. In chat, `OpenStation` opens that same card. The separate `Station` action filters trains serving a stop.

The station filter accepts an origin, destination or next station reported by the train. Other stops require the same verified local link as the board, checked against the entire live fleet before applying any other filters. A match can include a stop already passed. If the board is unavailable, the filter uses live evidence alone. Stations with local coordinates stay highlighted at overview zoom even when no trains match. Filtering makes no external journey requests.

## How PEC implements maps

PEC maps are implemented in React with MapLibre GL JS. The browser component in `app/ui/control-center/railway-map/railway-map.tsx` loads the map code on mount, attaches interaction handlers when MapLibre is ready and removes the map when the component unmounts.

Live map updates start with server-sent events from `/api/fleet`. The browser filters each fleet snapshot and updates a GeoJSON source named `trains`. MapLibre draws the new positions without recreating the map. Filters and selection belong to the current tab.

Map clustering is configured in `create-map.ts`. MapLibre groups nearby points within a 36-pixel clustering radius. A cluster preview shows the train count, late count and worst delay. Clicking clears the previous selection and zooms toward the cluster center. At zoom 14.5 or closer, hovering or clicking an overlapping group offers a train list. Selecting a train centers it, opens its details and highlights available route geometry.

An individual marker uses the delay color scale. The [heading tracker](../app/ui/control-center/railway-map/train-heading.ts) prefers movement of at least 10 m between matching observations up to two minutes apart. Otherwise it estimates a direction toward the next station or a corroborated onward stop at least 50 m away. A diamond means no reliable direction is available. These bearings cannot establish the exact track used.

The header switch changes the interface between English and Spanish. It updates map controls, hover labels, cards and the assistant’s response language while retaining the current selection and viewport. Station names, route identifiers and official messages retain their source spelling.

## Official alerts on the map

In live mode, **Alerts** (**Avisos**) in the footer uses an EventSource on `GET /api/notices`. PEC delivers the latest board on connection and sends changed snapshots, including refreshed timestamps, with heartbeat comments every 15 seconds. The browser reconnects independently of the fleet stream. A plain JSON request still retrieves one snapshot.

The first subscriber starts one shared Effect stream. The [notice stream](../app/backend/runtime/notice-stream.ts) polls [Renfe’s JSON feed](https://gtfsrt.renfe.com/alerts.json) over HTTP through the queue and 20-second cache. After success it waits 30 seconds. A failure doubles the previous wait, starting at 30 seconds on an initial failure and capping at 120 seconds. A successful read restores the normal interval. AI tools and individual notice lookups read one snapshot from this stream. Refreshing stops when the last consumer disconnects. The browser expires stale reports after two minutes even if the connection stalls. Monitoring shows the source status and any retry interval. The alerts card displays the feed timestamp.

Each tab shares the server’s cached [Renfe Cercanías data](https://data.renfe.com/es/dataset/incidencias-avisos). The card preserves the official text and uses Madrid time for the feed timestamp. Zero means the current feed reports no active notices. Failed, outdated and recorded feeds have separate states.

Opening an item requests `GET /api/notices?id=…`. Only exact GTFS stop IDs and route IDs can add map highlights. The importer stores route labels and their matching shape IDs in `noticeRoutes`. Rebuild older timetable files to enable line highlights. Amber lines show scheduled service coverage and do not establish which individual trains or track segments are disrupted. Unmatched references leave the original message available.

Selecting **Ask AI** (**Preguntar a la IA**) adds a removable attachment without sending a question. Only the server can resolve the notice. Detected delay clusters remain available separately through chat.
