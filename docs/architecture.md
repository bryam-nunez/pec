# PEC architecture

PEC is a [proof of concept](../assignment.md) for passengers using Spain’s railway network. One server process holds the current fleet, railway caches and monitoring data in memory. Each browser tab owns its map, filters, selected train or station, assistant draft and conversation.

## Inside the workspace

The [page](../app/page.tsx) reads the [current fleet](../app/backend/runtime/fleet.ts) on each request. The [control center](../app/ui/control-center/control-center.tsx) floats the [assistant](../app/ui/control-center/assistant.tsx) over the right side of the map on desktop. Use the sidebar button beside GitHub to expand the map or bring the assistant back. Collapsing the panel preserves the conversation and draft in the tab. On phones the assistant opens in a drawer. The canvas fills the window. [MapLibre padding](../app/ui/control-center/railway-map/create-map.ts) reserves space for the header, summary and desktop assistant so the camera centers the network in the visible area. [Train selection](../app/ui/control-center/railway-map/train-camera.ts) also accounts for the open detail card. The [station finder](../app/ui/control-center/train-stops.tsx) in Filters ranks local names and codes and falls back to stops reported by the fleet when the local index is missing. Picking a match dispatches `selectStation` without clearing filters or a draft.

Selecting a train eases the camera toward its reported location and fades unrelated trains and tracks. Use the crosshair in the train card to [follow the train](../app/ui/control-center/use-follow.ts). Each new position recenters the camera without moving the marker between observations. Dragging the map or panning with arrow keys releases tracking. Escape returns from a selected train to the network overview while keeping filters. Home also clears filters.

The map displays the [route](../app/ui/control-center/railway-map/track-features.ts) and stop markers as soon as their respective data arrives, even while the camera moves. Estimated sections are dashed. Stop markers use the same itinerary as the card and require matching local station coordinates. Reduced motion skips camera easing and interface animations. Footer figures change directly to the new values and animate into place.

The [header](../app/ui/control-center/network-header.tsx) switches between the map and application monitoring, toggles dark mode and changes the interface language. The [language provider](../app/ui/language.tsx) starts in English and restores Spanish from `pec.language` in local storage when available. It updates the document language and title. Changing language preserves the map and conversation and sets the requested language for subsequent assistant replies. The browser keeps station names, train numbers and command identifiers independent of translated labels.

## Server startup and fleet state

[Local development](development.md#local-installation) uses Vite on port 5173 by default. [Compose](containers.md) first runs the data setup, then publishes Vinext directly on localhost port 3000. The [container build](../Dockerfile) registers the two browser map paths with empty files. The read-only mount supplies their actual contents at startup. The archive stays out of the image.

[Server startup](../instrumentation.ts) starts one [fleet source](../app/backend/runtime/fleet-source.ts) per process. Development uses Vinext registration. The production start script sets `PEC_SERVE=1` to start at entry load before the first request. The source and state survive module reloads. Restart the server to change source settings or ingestion code.

The [fleet store](../app/backend/operators/ingestion/effectful/current-fleet/implementations/memory.ts) validates a snapshot before replacing the current report. It also retains [minute summaries](../app/interfaces/fleet-history.ts) for up to an hour of delay trends. A disconnect clears both the snapshot and this history. A restart clears all process-local state.

Live mode shares the recorder’s SSE parser. It treats blank origin, destination and next station codes as missing so one unknown stop cannot block a fleet update. A dropped connection, invalid event or 90 seconds without a valid snapshot triggers a reconnect. Retries start at five seconds and double up to a minute, respecting longer provider rate limits. A valid snapshot resets the delay. The header shows the last publication time. During upstream outages the server emits the JSON string `"unavailable"` to current and new subscribers and clears the timestamp. Recorded mode uses the existing replay clock instead.

## How a tab gets a reply

The [composer](../app/ui/control-center/use-chat.ts) posts the question, language, optional selection, connection choice and up to eight previous pairs to [`/api/chat`](../app/api/chat/route.ts). The [runtime](../app/backend/runtime/chat.ts) supplies the approved [language model](../app/backend/runtime/chat-model.ts) and cancels work on disconnect or after 60 seconds. The [pipeline](../app/backend/pipelines/answer-chat.ts) builds the prompt and streams the answer. PEC retains no server-side conversation between requests.

The [message controls](../app/ui/control-center/message-pair.tsx) let the passenger retry a question or edit it in place. The tab sends the original attachment and up to eight exchanges preceding that question. A successful answer replaces the selected exchange and later turns. A failure restores the original conversation. The composer draft is independent.

The [tool handlers](../app/backend/runtime/railway-tools.ts) belong to one answer. They can inspect the attached train, line, station or notice, query the fleet, retrieve local documentation and request map changes. The model can also ask for additional evidence from Trenalia through a restricted pair of tools. Effect runs handlers sequentially for up to four model generations in total. The [tool budget](../app/backend/operators/intelligence/pure/tool-budget.ts) stops repeated calls with identical serialized arguments and limits each answer to six tool calls.

The [stream reader](../app/ui/control-center/read-answer.ts) handles text, usage counts, sources, map requests and completion. For a successful `nearby_trains` call the server emits a map request and completion together. The [browser](../app/ui/control-center/nearby.ts) computes the list from live coordinates without another model round. Only a completed reply can enter history or apply commands to the sending tab. See the [assistant guide](assistant.md) for configuration and usage.

## Where railway evidence comes from

| Source                                | Server behavior                                                                                                                                                                                                                                                                                                           | What the passenger sees                                                                                                      |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| RadarDeTrenes or a recording          | One fleet reader publishes validated reports                                                                                                                                                                                                                                                                              | Current positions, delays and live journey identity                                                                          |
| Local timetables and railway geometry | Resolve stops and paths, with bounded provider lookups when applicable                                                                                                                                                                                                                                                    | Additional journey detail. Missing evidence leaves the live train visible.                                                   |
| Renfe Cercanías                       | [One shared refresh loop](../app/backend/runtime/notice-stream.ts) reads official notices over HTTP while subscribed                                                                                                                                                                                                      | The footer and notice panel receive [a separate SSE stream](../app/api/notices/route.ts). Chat can inspect the same notices. |
| Trenalia                              | The [per-answer registry](../app/backend/runtime/trenalia.ts) admits discovered tools from a [local list](../app/backend/operators/railway/pure/trenalia.ts). The [MCP client](../app/backend/operators/railway/effectful/provider/implementations/trenalia.ts) checks the current read-only declaration on a cache miss. | Attributed evidence in chat, including estimates. Collision estimates cannot establish an accident or railway safety.        |

Trenalia is the sole MCP endpoint. Calls use the same [queue and cache services](../app/backend/runtime/railway-services.ts) as other railway lookups. The model supplies constrained fields. PEC chooses the endpoint, scheduling and reuse policy. The MCP request excludes chat text and model credentials. See [railway data](railway-data.md) for source limits.

## How monitoring works

The [dashboard](../app/ui/monitoring/overview.tsx) opens in the current tab. The map and assistant stay mounted but become inert while monitoring is visible. The dashboard fetches [`/api/monitoring`](../app/api/monitoring/route.ts) on opening, on a window change and every 30 seconds. Closing it cancels refreshes.

The [monitoring runtime](../app/backend/runtime/monitoring.ts) combines [in-memory aggregates](../app/backend/operators/monitoring/effectful/metrics/implementations/memory.ts), process health and [Effect railway metrics](../app/backend/operators/railway/effectful/operations.ts). The 1, 6 and 24 hour views cover request traffic, delays in receiving response headers, errors and model usage. Queue and provider timings and cache counters cover the server lifetime. A stream can continue long after its response headers arrive. See the [monitoring guide](monitoring.md) for interpretation.

## How a tab receives fleet updates

The [fleet endpoint](../app/api/fleet/route.ts) serves `GET /api/fleet` as Server-Sent Events. Each connection immediately receives the current value and then each new snapshot as JSON. The first message after connecting or reconnecting is `null` if the server is waiting for data. A snapshot with `trains: []` reports zero trains. Clients receive no earlier history. Disconnecting ends only that client's subscription.

The [live control center](../app/ui/control-center/live-control-center.tsx) starts with the complete snapshot from the server and opens a fleet EventSource while the tab is visible. [Subscriptions](../app/ui/control-center/subscribe.ts) close the fleet and notice streams in hidden tabs to free HTTP connections for map tiles. Returning to a tab reconnects to the latest snapshots. Each valid message replaces the snapshot in React state. The footer compares the filtered count with `fleet.trains.length`. Waiting, an unavailable feed and a valid empty fleet have distinct displays. If a train moves while the count stays at 102, the workspace still gets the new position.

The map uses one GeoJSON source for trains. When the map is ready, React passes each snapshot and selection to the [train layer](../app/ui/control-center/railway-map/train-interactions.ts). It indexes reports by ID and calls `setData` with [one point per report](../app/ui/control-center/railway-map/train-points.ts). Each point carries the train's `id` and coordinates in longitude, latitude order. Replacing the collection removes departed trains and keeps the camera in place. Waiting and empty snapshots clear points, counts and previews.

[MapLibre](../app/ui/control-center/railway-map/create-map.ts) groups nearby points using a 36-pixel cluster radius. The [train layers](../app/ui/control-center/railway-map/train-layers.ts) draw a delay-colored arrow or diamond for one train and a numbered circle for a group. The number counts reports close together on the map. They may be at different stations. Zooming in separates nearby positions. Trains sharing coordinates keep a count even at maximum zoom. The footer summarizes all matching trains, including those outside the viewport. The source receives the filtered snapshot. [Cluster arcs](../app/ui/control-center/railway-map/overlays.ts) represent the proportion of trains in each delay band.

The [heading tracker](../app/ui/control-center/railway-map/train-heading.ts) compares consecutive visible reports for the same train and trip. It uses movement of at least 10 m within two minutes to reduce jitter and skips gaps in observations. Repainting the same observation preserves its direction. With no measured movement, an arrow points toward the live next stop if local coordinates place it at least 50 m away. When that stop is too close or lacks coordinates, the tracker uses the [same stop order](../app/interfaces/stop-order.ts) as the journey card to find the following stop. It respects the live endpoint even when the timetable continues farther. If multiple variants include the reported next stop, the marker can also use their shared onward leg. Each relevant variant must support the live endpoints in order, identify the next stop uniquely and agree on the following stop. This evidence only affects direction. It does not establish a full itinerary. Neither estimate requires a complete track. Straight-line estimates can differ from the track on curves. A diamond means direction is unknown. The marker color always uses the same delay bands as the cluster arcs. No journey requests are needed.

Controls use black, white and neutral grays. The footer uses amber for “running late” and gray when the filter is unavailable. Selected filters use contrast, weight or a check mark. Delay colors and provider badges retain their meaning across the map and the panels.

The delay bar uses the same six bands as the train markers. Each count includes trains matching every active filter except Delay, so passengers can see how many trains another range would add. A missing fleet shows a waiting message. A received fleet with no matches shows zero.

Individual previews, map choices and journey details share a [passenger label](../app/ui/control-center/train-label.tsx). Lead with the reported line or service and destination. Show the next station, delay and train number below. Older reports without a line, service or destination use the number as the heading. The badge uses the provider’s six-digit hex service color or a black fallback. Several lines can share one color, so the text always identifies the line. Labels are display metadata and never change selection or trigger a timetable lookup.

For a group, MapLibre's `getClusterLeaves` returns the member points. The browser looks up their IDs in the current snapshot and [summarizes the delays](../app/ui/control-center/railway-map/train-preview.ts). All members count toward the total. Only positive delays count as late. The worst delay is zero when every known report is early or on time. If all delays are missing, both delay metrics read “Unknown”.

The map reuses one popup. After a snapshot changes, it checks what is under the pointer once the new points have rendered. Leaving the marker, navigating the map or replacing the fleet invalidates pending lookups. A late response cannot reopen an old preview.

The browser clears train markers, counts, train details and route geometry on an upstream outage, browser connection error or invalid event. The footer explains the failure. A valid snapshot restores the network. A `null` event returns to waiting. Scheduled station data can be viewed independently. Leaving the workspace closes the connection.

## How one tab controls its map

[Map commands](../app/interfaces/map-command.ts) carry identifiers and filter criteria. The [explorer](../app/ui/control-center/use-explorer.ts) supplies the current tab’s fleet, stations and callbacks. Station lookup, filter changes and Home use this interface. The assistant can include the visible selection label in a message. After a confirmed reply, the sending tab resolves the [map request](../app/ui/control-center/change-map.ts) against its current fleet, station index and filter panel. A filter batch is validated before any changes. Read-only queries list available values or active choices locally. Cancellation discards pending actions.

For example, given a late train with ID `ld-18030` and a station with coordinates for Madrid-Chamartín, a caller can request three actions together.

```ts
ui.dispatch([
  { type: "setFilters", filters: [{ field: "Status", value: "Running late" }] },
  { type: "focusStation", code: "17000" },
  { type: "selectTrain", id: "ld-18030" },
]);
```

[The handler](../app/ui/control-center/map-commands.ts) checks the entire batch before applying actions in order. A malformed command, unavailable station focus or missing or filtered-out train rejects the batch without moving the map. Selecting a hidden train from a station board explicitly clears filters first. A new station filter can only use live stop evidence during that batch. Local timetable matches arrive asynchronously.

`focusStation` moves the camera without opening a card. `selectStation` opens the board even if the station lacks coordinates. Camera moves start immediately, so the final train selection takes precedence over an earlier focus. `reset` restores the overview. The [command tests](../app/ui/control-center/map-commands.test.ts) exercise these rules with independent map targets.

## How selection follows a train

Clicking or tapping a numbered circle centers the map on that group and zooms to MapLibre’s next split, capped at zoom 14.5 to keep the station and surrounding streets visible. Manual zoom remains available up to level 22. A cluster click clears the previous train, selection ring and route just like Escape, even while the next split is loading. Hovering alone preserves the selection. A camera move or newer click cancels pending expansion. When the fleet refreshes during a click, [the picker](../app/ui/control-center/railway-map/train-picker.ts) rechecks the clicked point and only resumes if it still contains a cluster.

At zoom 14.5 or closer, hovering over or tapping a remaining group opens [train choices](../app/ui/control-center/railway-map/cluster-choices.tsx) on the map. The list sorts by delay, largest first and unknown last. Duplicate codes also show IDs. Moving into the list keeps it open while fresh reports arrive.

Choose a row or click a single marker to open [journey details](../app/ui/control-center/train-journey.tsx). Every explicit selection, including a repeat click, [centers the camera](../app/ui/control-center/railway-map/train-camera.ts) on the latest reported position in the uncovered part of the map. If the overview restricts panning, the camera increases zoom in quarter steps up to 14.5 until centering is possible. The map still respects its geographic bounds. Fleet updates move the marker and leave the camera where the passenger put it. A ring follows the selected marker or its containing group. Escape, Close, clicking empty space or losing the train dismisses the card.

The [journey card](../app/ui/control-center/train-panel.tsx) floats at the upper left on maps at least 660 pixels wide. On narrower maps it sits above the bottom controls. The map measures the card area before selection to position the marker without resizing the map. The stop list scrolls within the card. Selecting another train updates that same card.

Home cancels pending cluster clicks, dismisses previews and clears the search, filters and selection. The camera returns to the minimum zoom and center calculated for the current viewport. The live feed continues.

The panel displays the current SSE report immediately. `GET /api/trains/{id}` returns `{ live, itinerary }` and `?view=path` returns `{ live, path }`. The [handler](../app/api/trains/[id]/route.ts) checks the fleet again after each [lookup](railway-data.md). Only an absent train returns 404. Missing or superseded evidence leaves a live report with no usable enrichment.

The [browser](../app/ui/control-center/use-journey.ts) uses the returned live report to verify the selection. Only SSE updates the displayed train. A change to ID, service type, train code, trip ID, endpoints, next station or Madrid service day cancels obsolete requests. Movement and delay updates keep the existing evidence. Stops and missing paths refresh after a minute. A partial schedule identifies the limit of known stops. Stop times remain outside this view.

The [timetable resolver](../app/backend/operators/railway/effectful/timetable.ts) tries a local Renfe schedule first. Only verified rail services with unresolved stops use the provider cache and queue. A missing rail index, a bus or a mixed block leaves the fleet report visible without a stop list. A scheduled stop list carries its service date while the fleet remains the source for current delay and next station. The [passenger journey study](passenger-journeys.md) checks which selected trains can be linked to scheduled stops and a route on the map.

Selecting a train also requests `GET /api/trains/{id}?view=path` independently of stops. [useRailPath](../app/ui/control-center/use-journey.ts) cancels obsolete requests and keys results to the journey. MapLibre draws known sections as solid lines below markers and labels. Sparse timetable shapes retain their usable sections. Both timetable and provider paths can return a separate [estimated link](railway-data.md#estimated-railway-links) between adjacent sections. The browser draws estimates as dashed lines, falling back to a straight link between distinct endpoints. Estimates never change the confirmed sections or the cached provider response. Switching trains or clearing selection removes the old line. The panel reports full, partial or unavailable coverage because small breaks can disappear at overview zoom.

## Where does a change belong?

Follow the data on the server and the screen in the browser. Add each file or directory when its first use arrives.

```text
app/
├── layout.tsx, page.tsx, globals.css
├── api/                      HTTP routes
├── interfaces/               Data shared across the network boundary
├── backend/
│   ├── runtime/              Assemble services and execute Effects
│   ├── pipelines/            Compose workflows against contracts
│   └── operators/
│       ├── ingestion/
│       │   ├── pure/         Parse incoming reports
│       │   └── effectful/
│       │       ├── settings/       Environment settings
│       │       ├── current-fleet/  Shared snapshot
│       │       └── fleet-source/
│       │           ├── service.ts
│       │           └── implementations/
│       │               ├── live.ts
│       │               ├── recording.ts
│       │               └── replay-fleet.ts
│       ├── intelligence/     Model adapters, tools and evidence selection
│       ├── monitoring/       Application metrics and in-memory aggregation
│       └── railway/
│           ├── pure/         Calculate distances and station calls
│           └── effectful/
│               ├── provider/       HTTP and Trenalia MCP
│               ├── queue/          Request scheduling
│               ├── cache/          Shared lookup results
│               ├── timetable/      Daily files
│               ├── track-network/  Railway map files
│               ├── railway-data.ts Journey resolution
│               ├── notices.ts      Compose railway services
│               └── trenalia.ts     Validate and cache MCP lookups
└── ui/
    ├── language.tsx          Browser language preference
    ├── monitoring/           Application dashboard
    ├── shared/               Reusable controls, including shadcn/ui
    └── control-center/
        ├── toolbar.tsx
        ├── railway-map/
        ├── assistant.tsx
        ├── train-stops.tsx
        └── summary.tsx
```

Start at the route to see what the passenger requested. Follow its runtime import to see which dependencies are supplied. Open the pipeline to read the behavior, then an operator for the details.

- [Fleet startup](../app/backend/runtime/fleet-source.ts) chooses the live feed or a completed recording. Both implement [FleetSource](../app/backend/operators/ingestion/effectful/fleet-source/service.ts). The runtime supplies `FleetSource` and `FleetStore` to [ingestFleet](../app/backend/pipelines/ingest-fleet.ts). Adding a source changes the runtime selection and adds an implementation. The pipeline still receives reports.
- [Passenger requests](../app/backend/runtime/railway.ts) supply [JourneyReader](../app/backend/operators/railway/effectful/journey-reader.ts) with the latest fleet and a lookup backed by the shared queue. [readJourney](../app/backend/pipelines/read-journey.ts) checks the train again after the wait. A changed delay keeps the path, a changed journey drops the old path and a departed train returns no result.

### When does an operator need a service?

| Responsibility                                                     | Location under `operators/<category>/`                     |
| ------------------------------------------------------------------ | ---------------------------------------------------------- |
| Calculate a result from explicit inputs                            | `pure/`                                                    |
| Validate, fail or combine Effects using declared dependencies      | `effectful/`                                               |
| Access files, network, configuration, time or shared mutable state | `effectful/<capability>/service.ts` and `implementations/` |

Use a service for an external capability even when there is one implementation. Keep the contract independent of the adapter. A temporary set of visited vertices inside a calculation can stay local. A cache that carries results between requests needs a service.

The [railway service](../app/backend/operators/railway/effectful/notices.ts) asks for `RequestQueue`, `JourneyCache`, `TimetableStore` and `TrackNetwork`. The [runtime](../app/backend/runtime/railway-services.ts) supplies the four services. The queue also requires `RailwayProvider`. It shares a request budget across passengers and chat. The runtime builds these services once for the server. An isolated test can supply a simulated provider and timetable.

The [settings implementation](../app/backend/operators/ingestion/effectful/settings/implementations/environment.ts) reads the environment at startup. The [runtime](../app/backend/runtime/settings.ts) supplies those settings. Browser code only receives a flag indicating recorded mode from fleet settings. Keep shared browser data in `interfaces/`.

## Follow one fleet update

```text
Provider → live parser ─┐
                        ├→ ingestFleet → current fleet → SSE → map
Recording → replay ─────┘
```

Suppose train 03112 is selected. Its delay changes from 5 to 17 minutes.

1. **Ingestion** validates the provider snapshot and converts the delay to the agreed unit. The server owns the upstream connection, retry policy and provider limits. Opening another browser tab should reuse the feed.
2. **The pipeline** publishes each valid report to the shared fleet. A disconnect clears it and signals unavailability to subscribers.
3. **The API** sends the updated snapshot using the shared interface. The browser keeps the latest snapshot separately from the selected ID.
4. **The UI** looks up 03112 in the new snapshot. The details now show 17 minutes without a second click. If the feed stops, remove live information and display the error. An unavailable feed and a valid empty fleet need distinct displays.

## Keep the interface stable

Replay and live ingestion share [FleetSnapshot](../app/interfaces/fleet.ts). Effect Schema validates the JSON and supplies the TypeScript types. The [examples](../app/interfaces/fleet.test.ts) exercise both accepted and rejected snapshots.

- `updatedAt` records when the fleet was published. Each train's `observedAt` comes from its own report (`timestamp`). Both use UTC strings ending in `Z` with seconds or milliseconds.
- Use `id` to track a train across updates. It must be unique within a snapshot. Display `trainCode` as text so `00801` keeps its leading zeros.
- `latitude` and `longitude` are degrees. `fixSource` preserves how the position was obtained. A synthetic report can have an observation time without a GPS fix.
- `delayMinutes` is a signed whole number. For example, `-2` means two minutes early, `0` means on time and `null` means unknown.
- Derive the count from `trains.length`. An empty array means the provider reported zero trains. A missing array fails validation.

These are the intended import directions between areas. Each area can also use its own files.

| Area          | May import from                   |
| ------------- | --------------------------------- |
| `api/`        | `backend/runtime/`, `interfaces/` |
| `backend/`    | `interfaces/`                     |
| `ui/`         | `interfaces/`                     |
| `interfaces/` | No other PEC area                 |

The [model runtime](../app/backend/runtime/model.ts) supplies model settings and the two protocol adapters. `GET /api/model` returns public metadata. `POST /api/model` accepts either the string `"server"` or a complete tab configuration. Both the endpoint and credentials come from the same configuration. The server accepts public HTTPS destinations by default or exact configured base URLs when restricted, rejects redirects and returns only a status. Each test sends one fixed prompt with a 30-second timeout and no retry. A rate limit is reported to the tab. Checks bypass the railway queue and caches.

The browser talks to routes over HTTP. Keep provider clients, credentials and model integrations on the server. Shared schemas must be safe to load in the browser.

Oxlint checks direct imports. The runtime can call a single operator directly for simple reads such as a station catalog. The [boundary checks](rules.md#application-boundaries) catch specific imports and calls. Review indirect dependencies and changes to the meaning of shared fields separately.

## Grow the UI through examples

Use simulated snapshots that satisfy the same interface as live data for isolated UI checks. Keep user choices such as selection and panel visibility in UI state. Derive counts and visible trains from the current snapshot and filters.

- Keep the map, layers and related tests in `railway-map/`. Apply the same rule to a pipeline that gains supporting files.
- Keep a custom marker close to its map. Move a custom control to `ui/shared/` once another screen needs it. Place reusable shadcn/ui controls there from the start.
- Write Storybook stories for independently meaningful components and critical scenarios across the control center. Cover a selected marker in isolation, then show what happens to that selection during a stale feed and recovery. Let the parent story cover small internal details.
- Check both themes and both languages. Keep status colors consistent across map layers, tooltips and cards. Test translated labels at narrow widths and include accessible names.
