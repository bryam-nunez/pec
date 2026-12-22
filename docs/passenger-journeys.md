# Can we highlight a passenger’s whole journey?

**Two local timetables are a useful starting point. They cannot supply a reliable track line for every train.** An exploratory match found one scheduled trip with the reported endpoints for 302 of 345 reports in a single fleet event. That count preceded the rail-only eligibility and next-stop checks. A stop list and a drawable path need separate checks.

This study records the original sample. The [installation steps](../README.en.md#installation) prepare current timetables. Reproducing the historical counts requires the [original inputs and service date](railway-data.md#prepare-a-local-timetable). The [current policy](railway-data.md) keeps every live journey and reports partial schedules and track coverage separately.

## Why a live journey can have a partial stop list

Take train `75517` from Guadalajara to El Escorial. The live destination was El Escorial, but the provider returned only 19 stops ending at Madrid-Chamartín. Its route request returned 404.

Renfe’s commuter timetable offered a possible continuation. The two trips shared a vehicle block, station and arrival/departure times at Chamartín. Counting the shared stop once gave 30 scheduled stops.

| Trip ID         | From             | To               |
| --------------- | ---------------- | ---------------- |
| `1052S75517C2`  | Guadalajara      | Madrid-Chamartín |
| `1052S75021C8a` | Madrid-Chamartín | El Escorial      |

A [GTFS block](https://gtfs.org/documentation/schedule/reference/#tripstxt) identifies vehicle use. It cannot by itself tell a passenger whether they can stay aboard. A partial response should never silently change their destination.

## Which journeys matched?

One raw [RadarDeTrenes fleet event](https://radardetrenes.com/docs) published on 19 December 2026 at 14:40:48 UTC contained 345 distinct provider IDs and 331 distinct display codes. The results count reports. Code `71872` appeared under three IDs. Keep the provider ID for selection and the train number for display.

| Service in the event | Reports |  Direct | Section | Linked | Duplicate | Unmatched |
| -------------------- | ------: | ------: | ------: | -----: | --------: | --------: |
| Commuter             |     231 |     213 |       4 |     10 |         0 |         4 |
| Regional (MD)        |      63 |      44 |      19 |      0 |         0 |         0 |
| High speed (AV)      |      20 |      19 |       1 |      0 |         0 |         0 |
| Long distance (LD)   |      17 |      14 |       0 |      0 |         1 |         2 |
| Avant                |      10 |       9 |       0 |      0 |         0 |         1 |
| Avlo                 |       3 |       3 |       0 |      0 |         0 |         0 |
| Other                |       1 |       0 |       0 |      0 |         0 |         1 |
| **Total**            | **345** | **302** |  **24** | **10** |     **1** |     **8** |

- **Direct** means one active trip matched both endpoints. **Section** means both stations appeared in order inside a longer trip. Check the next stop before trimming. On `15914`, the reported next stop was beyond the first occurrence of the destination. The provider route visited Portbou twice.
- **Linked** counts possible continuations like `75517`. **Duplicate** covers `00530`, which had two active trip IDs with identical stop codes and times. **Unmatched** means the available records could not establish both endpoints.

## Can we draw the route?

**Commuter.** All 231 reports had a matching trip and a line shape. Of 227 with candidate journeys, 202 passed a preliminary station alignment check. For 22, at least one station lay over 250 m from the line. Another three failed the stop order check. Some shapes ran backwards or continued past the destination. Clip each leg to the stops and orient it in travel order.

**Other services.** The second timetable contained no `shapes.txt` and no active trip referenced a shape. Joining stations with straight lines would misrepresent the tracks.

**Provider fallback.** I tested `GET /api/v1/trains/{id}/route` on 19 selected cases, including difficult matches. All 11 `ld-` requests and 3 of 8 `c-` requests returned geometry. Only three of the 14 responses had one connected range spanning the entire geometry. This targeted sample cannot estimate fleet-wide coverage.

The [provider guide](https://radardetrenes.com/docs) describes this endpoint as long-distance only. The [OpenAPI schema](https://radardetrenes.com/openapi.json) and observed responses also support some commuter journeys. Draw each `railSections` range separately, including its start and excluding its end. Leave gaps visible. The five 404s had no verified route. Their `/stops` responses included one null result and the incomplete list for `75517`.

## What PEC implements today

1. The [live fleet](railway-data.md#live-fleet-and-selected-journeys) defines the train and destination. Selecting a train opens its own card on the left or a sheet on a small screen. The assistant stays separate. A failed lookup leaves the live train intact.
2. The [stop resolver](railway-data.md#resolve-scheduled-stops-locally) uses a daily rail-only index. It can accept a verified section, including a commuter prefix or suffix marked partial. It never stitches trips together based on vehicle blocks. The earlier rail-only check found 320 full stop lists among 336 eligible reports, including 23 trimmed sections.
3. [Track coverage](railway-data.md#selected-train-path) is independent of stop coverage. The map draws trusted sections as solid lines, estimates internal gaps with dashed lines and leaves missing ends blank. The offline checks measure how many internal gaps can follow mapped railway. Their percentages cannot tell a passenger how often the full route is available.
4. The server shares one fleet stream per process and combines identical in-flight route or stop requests. [Timetable refresh](railway-data.md#prepare-a-local-timetable) is manual. Check the service dates before using a new archive.

## Compare the samples

| Question                                                               | Sample                                                                                                                      | Result                                    |
| ---------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| Which reports had one direct timetable match in the exploratory study? | All reports at 14:40 UTC                                                                                                    | 302 of 345                                |
| Which commuter reports had any local geometry?                         | Commuter subset of that event                                                                                               | 197 of 231, including 31 continuous paths |
| How many internal gaps followed mapped rail?                           | [Original commuter denominator](railway-data.md#reproduce-the-commuter-coverage-check), excluding added partial itineraries | 1,209 of 1,213                            |
| How many long-distance reports had a matched path?                     | [Separate 20:45 UTC capture](railway-data.md#reproduce-the-long-distance-coverage-check)                                    | 83 of 108, including 21 continuous paths  |
| How many internal gaps followed mapped rail in those 83 paths?         | Long-distance gaps                                                                                                          | 117 of 135                                |

The two fleet events describe different moments on 19 December 2026. A journey can contribute many gaps or none. Counting a successful estimate once per gap gives more weight to trips with fragmented geometry.

## Repeat the checks

Use the raw event from `/api/v1/fleet/stream?type=all`. At the time of this study the [recorder](../scripts/capture-fleet.ts) dropped `type`, `tripId`, origin, destination and next-station codes. Those earlier recordings cannot reproduce these joins.

1. Load both Renfe GTFS archives. Preserve leading zeros, trim padding and filter active services using `calendar.txt` and any `calendar_dates.txt` exceptions. This afternoon sample used 19 December in Europe/Madrid. Overnight trips need a separate service-day check.
2. For [commuter services](https://data.renfe.com/es/dataset/horarios-cercanias), join `tripId` to `trips.trip_id`. For [regional, long-distance and high-speed services](https://data.renfe.com/dataset/horarios-de-alta-velocidad-larga-distancia-y-media-distancia), none of the 114 reports had `tripId`. Match `trainCode` to `trip_short_name`. All 114 had candidates and 20 had several.
3. Sort `stop_times.txt` by numeric `stop_sequence`. Compare station codes with both endpoints, then check sections and time-contiguous legs in the same block. Check next-stop membership separately. A timetable match alone cannot confirm the train’s actual progress.
4. Project each stop onto the nearest segment of its trip shape. Require strictly ordered positions in either direction for each leg. The 250 m tolerance was exploratory. At 100 m, 178 reports passed. At 500 m, 205 passed. None of these checks proves track accuracy between stations.

The original checkout has a Git-ignored offline sample in `recordings/journey-study-20261219/`. Its README describes the checksums, analysis commands and per-report CSV. A fresh download may cover different service days. Source data from Renfe and ADIF via [RadarDeTrenes](https://radardetrenes.com), with Renfe timetable data under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
