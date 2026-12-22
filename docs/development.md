# Development

Choose [Docker Compose](containers.md) to run the packaged app or [install locally](#local-installation) to work on the code. Both paths use [the same data setup](../scripts/setup-data.sh).

For a server change, follow the [runtime, pipeline and operator guide](architecture.md#where-does-a-change-belong). Run `vp test --run app/backend app/api` for focused coverage and `ast-grep scan` for execution boundaries.

PEC uses the Node starter from `create-vinext-app@1.4.9`. Vinext provides React App Router routes through the existing Vite+ toolchain. Tailwind CSS runs through PostCSS.

## Local installation

The commands below assume Linux with GNU coreutils (including `sha256sum` and `ln -T`), Git, Node.js 24, [Vite+](https://viteplus.dev/guide/), [PMTiles CLI 1.31.2](https://github.com/protomaps/go-pmtiles/releases/tag/v1.31.2), `curl`, `jq`, Python 3.11+ and time zone data for Europe/Madrid. Leave about 5 GB free for map extraction in addition to the dependencies. Use [Compose](containers.md) if you prefer to keep these dependencies inside containers.

```sh
git clone https://github.com/bryam-nunez/pec.git
cd pec
vp install --frozen-lockfile
sh scripts/setup-data.sh
vp dev
```

Open the URL Vite prints, normally [localhost:5173](http://localhost:5173/). Wait for the map to render, zoom in, then open **Filters → Train stops** and search for Barcelona-Sants. The map can load before the first fleet report. A model is optional. Configure one in [Model settings](assistant.md#bring-a-token-for-one-tab).

- **Start again** with `vp dev`. Stop with Ctrl+C. To update a clean checkout, stop the server, run `git pull --ff-only` and repeat the last three commands above.
- **Check the data** with `sh scripts/basemap.sh verify`. Setup reuses verified files and prepares seven days of [Renfe timetables](railway-data.md#prepare-a-local-timetable) when today's Madrid index is missing or invalid. Rerun setup when coverage expires. For an expired map download, see [snapshot recovery](#provision-the-spain-basemap).
- **Contribute** by [installing the Git hooks](#set-up-a-checkout) and [checking a change](#check-a-change). You can run PEC without the contributor tools.

## Working together

[Pair Programming](../.agents/skills/pair-programming/SKILL.md) is the default. You define the behavior and own the decision to accept it. The assistant writes the tests, code and documentation, then demonstrates one behavior at a time. A change should leave you able to evolve, maintain and operate it.

At each meaningful checkpoint, the assistant includes a short terminal sketch of the expected behavior, a failure, the change or the verified result. You can also say “show me” to look closer. When a decision is yours, the assistant illustrates the trade-off, recommends one option with a reason and waits for your answer.

The [show-me examples](../.agents/skills/show-me/SKILL.md#worked-examples) illustrate how to explain a problem. The assistant can consult one when needed and use the facts from your task. The [pairing walkthrough](../.agents/skills/show-me/examples/pairing.md) follows one boundary case from a decision to a test and review.

For example, should processing a snapshot push back the next one? Here's how the [replay test](../app/backend/operators/ingestion/effectful/replay-fleet.test.ts) checks that at 10× speed.

```text
2.0 s          2.1 s                         2.5 s
Snapshot 2 ───▶ Done processing ────────────▶ Snapshot 3
       100 ms                   400 ms wait
```

The [replay engine](../app/backend/operators/ingestion/effectful/fleet-source/implementations/replay-fleet.ts) measures from the start. Processing used 100 ms of the 500 ms gap, so only 400 ms remain. The test verifies this on a simulated clock. Browser rendering is a separate question.

If you're comfortable combining steps, the assistant can propose **Extended Pairing**. It must name the scope, checks and stopping point and ask for your approval. You can interrupt at any time. The next increment starts in Pair Programming again. Both modes use the same checks and leave the commit to you.

## Set up a checkout

These extra steps are for contributors. Skip the dependency install if you already ran it above.

Use Git, Node.js 24, Vite+ (`vp`), pre-commit and ast-grep. The local setup was verified with Node 24.15.0, Vite+ 1.10.0, pre-commit 4.7.0 and ast-grep 0.51.4. The recorder and map scripts run TypeScript directly with Node. The repository specifies pnpm 12.29.0 in [package.json](../package.json). Make the commands available on the PATH used by your Git client.

From the repository root, run these commands once per clone. The first install downloads dependencies and the isolated Commitlint environment.

```sh
vp install --frozen-lockfile
pre-commit install --install-hooks
touch "$(git rev-parse --git-dir)/.gitmessage"
```

[The hook configuration](../.pre-commit-config.yaml) installs both Git hooks. The pre-commit stage requires a local `.gitmessage` file, even for commits made with `git commit -m`. The last command creates it without overwriting an existing draft. [Configure your editor template](#review-and-commit) to see the draft when committing. If installation reports an existing `core.hooksPath`, check its origin with `git config --show-origin --get core.hooksPath` before changing anything.

## Run the app

Run `vp dev --host 127.0.0.1` and open the local URL it prints. The [control center page](../app/page.tsx) uses the [root layout](../app/layout.tsx) and [global styles](../app/globals.css).

Run `vp build` to build the app in `.vinext/build/`, then `vp run start --hostname 127.0.0.1` to serve it locally. Vinext listens on all interfaces by default. PEC has no login. Keep it on a trusted host. The production server needs [separate map asset serving](#view-the-interactive-map) for the browser.

By default the development server and the production start script open a shared RadarDeTrenes fleet stream at startup through [instrumentation](../instrumentation.ts). Use `vp run start` for production so the server eagerly starts ingestion. Builds and tests skip the feed. Stop the server to close it. A separately launched recorder uses its own connection.

To drive the same map with a completed capture, restart the server with the file you want. For example, from a checkout with a completed five-minute recording, run

```sh
recording=$(ls -t recordings/fleet-5m-*.ndjson | head -1)
test -f "$recording" && PEC_FLEET_RECORDING="$recording" vp dev --host 127.0.0.1
```

The header shows the date and time of the latest fleet update in mainland Spain (`Europe/Madrid`). Madrid is one hour ahead of UTC in winter and two hours ahead in summer. The time advances when a new snapshot arrives. Green means live data, gray identifies a recording or preview, amber means connecting or reconnecting, and red means the browser reports it is offline.

Choose **ES** in the header to switch to Spanish and **EN** to return to English. [The language provider](../app/ui/language.tsx) starts in English and loads the saved choice from `pec.language` if available. Check the Madrid date, the filter panel and the assistant labels. Changing language keeps the draft, earlier replies and map state. The next question carries the new language to the model. Railway names and quoted source text can retain their original wording.

Use **Monitoring** in the header to see [application health](monitoring.md) in the same tab. Press Escape or use the same button to return to the map. The map and conversation stay mounted.

The sun or moon beside the [GitHub link](https://github.com/bryam-nunez/pec) changes the map and interface together. The initial theme follows the operating system. A manual choice is saved locally under `pec.theme` when browser storage is available. To check it, zoom in, apply a filter, select a train and switch themes. The train, zoom and filters should stay in place. Reload to verify the theme persists.

Playback begins at server startup, runs once at the original speed and keeps the final snapshot. Joining later shows the current position in that shared playback. Invalid recordings never switch to live. Inspect the server log for file and validation errors. Recording mode suppresses live Renfe notices and Trenalia requests. Selecting a train can still make separate journey lookups when the local timetable permits it. Sending a question contacts the configured model. For a fully offline fleet preview use the [CLI](#replay-a-recording-offline).

To inspect the fleet stream, use the URL printed by the server, for example `curl -N http://127.0.0.1:5173/api/fleet`. The first event contains the current snapshot, `data: null` while waiting for the first snapshot, or `data: "unavailable"` during a feed interruption. The connection stays open until you press Ctrl+C. The [route test](../app/api/fleet/route.test.ts) publishes controlled snapshots to exercise updates without a live provider.

Keep application code and its tests under `app/`. See the [architecture guide](architecture.md) for where new code belongs and the [engineering rules](rules.md) for checks currently enforced.

## Provision the Spain basemap

For a regular installation, use `sh scripts/setup-data.sh` above. The following commands are for checking or replacing just the map. The app shell and Storybook work without a map.
Use [pmtiles 1.31.2](https://github.com/protomaps/go-pmtiles/releases/tag/v1.31.2), jq, sha256sum
and the dependencies from `vp install --frozen-lockfile`. From the repository root run

```sh
sh scripts/basemap.sh estimate
sh scripts/basemap.sh download
sh scripts/basemap.sh verify
```

[The lockfile](../scripts/basemap.lock.json) pins the Protomaps build, extraction settings,
PMTiles version and SHA-256 checksums. The [mainland snapshot](../scripts/mainland.geojson)
freezes the Geofabrik extraction boundaries. Normal downloads use these inputs even if newer
ones exist. Protomaps publishes a BLAKE3 hash of the whole planet for provenance. We fetch
only selected byte ranges and verify the archive and all four railway layers with SHA-256 before installing them.

`verify` works offline with just jq and sha256sum. [Older builds expire](https://docs.protomaps.com/basemaps/downloads).
Keep a backup of all five files outside the checkout for recovery. Include `spain.pmtiles` and the four `railways*.geojson` files. To check a backup before restoring, run
`sh scripts/basemap.sh verify /path/to/backup` and copy the matching files into `maps/`.
A lockfile cannot recover deleted data if every copy is gone.

### Update the map deliberately

Choose a dated [Protomaps build](https://maps.protomaps.com/builds). With curl installed, run
`BUILD=YYYYMMDD.pmtiles sh scripts/basemap.sh update`, substituting the chosen filename.
This refreshes the Geofabrik boundaries, downloads the selected data and regenerates the lockfile.
Run `sh scripts/basemap.sh verify`, review the map, then commit the lockfile and boundary together.
Keep the generated files out of Git. A changed railway extractor can also change the expected output
and requires a reviewed lock refresh.

### Storage and coverage

The estimate prints two results. Add them to estimate the transfer. The script merges two
non-overlapping zoom ranges from the same build into one archive.

| Zoom | Coverage                                                                                                       |
| ---- | -------------------------------------------------------------------------------------------------------------- |
| 0–8  | A wider region from 32°W to 16°E and 20°N to 52°N keeps the Atlantic visible on wide screens.                  |
| 9–15 | The 15 mainland regions from [Geofabrik](https://download.geofabrik.de/index-v1.json) supply the detailed map. |

The 20261216 archive is 2.19 GB with the wider overview. Allow
about 5 GB of free space for both extracts and the merged file during a refresh.
The script replaces the previous archive only after `pmtiles verify` succeeds.
If an older map shows a grey strip west of Portugal, refresh the archive and reload the page.

Extraction keeps whole intersecting tiles. Adjacent territory can appear near borders,
and panning beyond the extracted area at a given zoom can reveal empty space.
The archive contains geographic context and mapped railway features. Live train positions come separately.

## Railway layers

The download step builds all four railway layers. If you already have `maps/spain.pmtiles`,
regenerate the layers offline from the repository root with Node 24 and the project dependencies.
Restart the server after replacing a layer so it reloads the graphs.

```sh
vp node scripts/railways.ts
sh scripts/basemap.sh verify
```

[The extractor](../scripts/railways.ts) reads mainland Spain at two resolutions and the northern narrow-gauge network at zoom 14. The mainline layers keep
`roads` lines with `kind=rail` and `kind_detail=rail`, excluding
features tagged with `service` such as sidings. It clips tile buffers, aligns crossings within
half a display pixel at each source zoom and removes duplicate segments. The 20261216 snapshot produces
four GeoJSON MultiLineStrings.

| File                           | Zoom |    Size | Use                                                                |
| ------------------------------ | ---: | ------: | ------------------------------------------------------------------ |
| `maps/railways.geojson`        |   11 | 1.23 MB | Browser overview and first route search                            |
| `maps/railways-detail.geojson` |   13 | 2.81 MB | Server fallback for missing paths, including bridges and junctions |
| `maps/railways-narrow.geojson` |   14 | 0.55 MB | Separate northern narrow-gauge graph for provider gaps             |

The fine mainline layer (`maps/railways-fine.geojson`, 3.60 MB) uses zoom 14 around every zoom 13 track vertex with one surrounding tile of buffer. The server loads it only for ambiguous provider gaps. Regenerating this layer adds 28,200 local tile reads for this snapshot.

The narrow-gauge layer keeps `kind_detail=narrow_gauge` without service tracks in northern Spain (roughly 9° W to 2° W and 42.4° N to 44° N). It is used only by the server.

All four use display geometry. It can merge nearby lines and cannot confirm the exact track a train uses.

MapLibre draws the overview below zoom 11 and switches to the archive's own tracks at 11.
Both layers use the same filter criteria and colour. Zoom into Madrid Atocha to see individual
tracks. If the overview is missing, the map remains usable and shows a notice. Regenerate
the file and reload. OpenRailwayMap was used only as a development reference.

## View the interactive map

Run `vp dev` or `vp run storybook` with the map files in place. The development servers serve
`/maps/spain.pmtiles` and `/maps/railways.geojson` directly. [RailwayMap](../app/ui/control-center/railway-map/railway-map.tsx)
loads [MapLibre and the PMTiles protocol](../app/ui/control-center/railway-map/create-map.ts) in the browser.
The opening view fits mainland Spain. Zoom into a numbered group to see individual arrows. The arrow shows recent movement or points toward the reported next stop. At that station it can point toward the following verified stop, even with partial track data. A diamond means direction is unknown. Hover over one train to see its delay above the matching color in the delay bar. A plus sign means late and a minus sign means early. On-time trains show “On time” and missing reports show “Delay unknown”. The label disappears when the preview closes. Cluster arcs show the share of trains in each delay range.

A small translucent label in the bottom-left corner keeps the MapLibre and OpenStreetMap credits visible. Zoom in and check that the adjacent metric scale adjusts from kilometres to metres. Home sits 10 px from the bottom edge, rising to 46 px on maps narrower than 370 px to clear the delay controls. The continuous delay bar forms the top edge of the credits. Hover over a color or use Tab to read its range and train count. Click or press Enter to include a range, then select it again to remove it. Try selecting two ranges and removing one from the footer. After selecting a train, use Home in the bottom-right to restore the opening view. Check that the selected ring and route disappear, the card closes and the fleet and assistant stay visible. Zooming out stops there, even after resizing.
Zoom in to pan. A simplified outline limits the camera centre while neighbouring
geography stays visible at the edges. This is a navigation aid and can include small areas
outside the border. The detailed extract excludes the islands, Ceuta and Melilla. City labels use local fonts. The map displays
[© OpenStreetMap contributors](https://www.openstreetmap.org/copyright).

To see trains without a live provider, run `vp run storybook` and open **Control Center → Workspace**. The synthetic reports use coordinates from a 16 December 2026 recording (Renfe/Adif via RadarDeTrenes).

- **Train Positions** shows six individual diamonds because the example has no movement history or next stops. **Reconnecting** clears the trains and shows an error.
- [Train Clusters](http://127.0.0.1:6006/?path=/story/control-center-workspace--train-clusters) shows four trains near Madrid and a single diamond at Cádiz. Hover over Madrid to see four trains, two running late and a worst delay of seven minutes. The Cádiz marker shows the service and destination above train `00005`, 11 minutes late. Moving away or zooming closes the preview.
- Select a train, then hover over the Madrid group. Its preview leaves the selection intact. Click or tap the group. The card closes, the route clears and the map centers on the group and zooms until one marker separates. Hover over the remaining three to see their delay summary. The footer still reads “5 trains”.
- Click the remaining three. They share coordinates, so automatic zoom stops at 14.5. Check that the station area is still visible and manual zoom still works. Hover or tap to see a list on the map with `00002` first. Move into the list and choose a train. The floating card opens on the left, or above the bottom controls on narrow maps. Scroll through the stops and close it with ×, Escape or an empty spot on the map. The desktop assistant stays visible throughout. Single markers such as `00005` open directly. Check that either selection centers the train in the uncovered map area. Pan away and wait for a fleet update. The map should stay put until you click the train again.
- [Unknown Delays](http://127.0.0.1:6006/?path=/story/control-center-workspace--unknown-delays) uses the same positions with all delays missing. Madrid still shows four trains. Both delay metrics read “Unknown”.
- **Empty Fleet** and **Preview** clear the markers and counts. The footer distinguishes an empty fleet from waiting for data.

Drag the map and zoom in. In the browser Network tab, filter for `spain.pmtiles`.
Expect HTTP 206 responses with byte ranges. Both PEC servers set `Cache-Control: no-store` on the archive. [Vite](../vite.config.ts) serves it directly during development, while [Vinext](../next.config.ts) applies the production header. Check WebGL and the archive path if the map is unavailable.

If loading stalls with several windows open, try keeping just one visible. Each visible live workspace uses separate fleet and notice streams. Hidden tabs release those connections and request the latest snapshots when visible again. Several visible windows can still exhaust browser connections.

If the page returns HTTP 500 after a syntax error, check the terminal and correct the source first. If checks pass but Vinext still shows the old error, stop and restart `vp dev`. For `module is not defined` in the provider route, check that the RSC environment in [vite.config.ts](../vite.config.ts) lets Node load `undici` directly.

All map files stay outside the app and Storybook builds. [Docker Compose](containers.md) mounts
the two public files under Vinext’s client directory at runtime. For other production deployments,
serve `/maps/spain.pmtiles` with HTTP byte ranges and `/maps/railways.geojson` on the same origin.

Deploy all five files from the same snapshot. The [server graph loader](../app/backend/operators/railway/effectful/track-network/implementations/filesystem.ts) reads all four GeoJSON files from
`maps/` under its working directory as needed. Only the overview GeoJSON and PMTiles archive need browser URLs.
Expect a single overview request per map load.
Check multiple zoom levels in the browser. A single successful range check can miss cache
issues. Vinext's immutable asset route returned full-file responses on subsequent requests
in Chromium. Keep the map separate from that route and preserve the
[basemap attribution](https://docs.protomaps.com/basemaps/downloads).

## Record fleet data for local replay

Run one capture at a time from the project root.

```sh
vp run fleet:capture
vp run fleet:capture --minutes 30
```

The default is five minutes. The [recorder](../scripts/capture-fleet.ts) opens one
[RadarDeTrenes SSE stream](https://radardetrenes.com/api/v1/fleet/stream?type=all)
for the requested duration. It ignores connection messages and keepalives.
Each complete `fleet` event becomes one validated [FleetSnapshot](../app/interfaces/fleet.ts)
per line. The [parser](../app/backend/operators/ingestion/pure/fleet-parser.ts) normalizes timestamps to ISO 8601 UTC strings with millisecond precision and drops extra provider fields.

The [train schema](../app/interfaces/fleet.ts) keeps the service `type`, optional GTFS `tripId`,
optional `line`, `productName` and `productColor`,
and the codes and names of the origin, destination and next station when available.
It trims station names and keeps leading zeros in codes. For example, a commuter report for
`75517` can include a trip ID while an express report for `03153` can omit it.
Earlier recordings still replay with those fields absent. Never substitute the display
number for a missing trip ID.

Completed files land in `recordings/fleet-<minutes>m-<start-time-in-ms>.ndjson`.
The directory is Git-ignored. Once the stream opens, an interruption or invalid snapshot leaves
a `.ndjson.partial` file. Only a capture that reaches its deadline with at least one snapshot gets the final name. The command exits without reconnecting. Start a fresh capture
when the feed is available again.

## Replay a recording offline

```sh
vp run fleet:replay --speed 60
```

The [preview command](../scripts/replay-fleet.ts) selects the newest completed
recording by start time and prints each update's original UTC time and train
count. It skips `.partial` files. Run it again after a longer capture finishes
to use that file. Pass `--file recordings/<filename>.ndjson` to choose a file.

The [replay operator](../app/backend/operators/ingestion/effectful/fleet-source/implementations/replay-fleet.ts) loads the recording
into memory and validates every snapshot before emitting the first one.
It rejects empty files and backwards timestamps. Playback runs once, offline.
The first snapshot arrives immediately. At the default speed of 1, each gap
matches the recorded publication times. At 60×, five minutes take five seconds
plus startup. Speed must be a positive finite number.

## Preview components in Storybook

Run `vp run storybook` and open [Control Center → Workspace → Preview](http://127.0.0.1:6006/?path=/story/control-center-workspace--preview) or [Phone](http://127.0.0.1:6006/?path=/story/control-center-workspace--phone). The [stories](../app/ui/control-center/control-center.stories.tsx) render the [shell](../app/ui/control-center/control-center.tsx) independently of the fleet stream. The interaction checks use English labels. If you have switched this Storybook origin to Spanish, choose **EN** and reload the story. Preview and Phone check the waiting state and layout. EmptyFleet shows zero trains and Reconnecting shows an error and removes the count. At 48rem and above, the assistant spans the full right edge alongside the header, map and status bar. Below that width the Assistant button opens a drawer.

Place `*.stories.tsx` next to the component. Give each meaningful state a named export with example inputs in `args`. For [control center scenarios](architecture.md#grow-the-ui-through-examples), compose the real components with simulated snapshots. Run `vp run build:storybook` to create the static catalog in `storybook-static/`. The catalog build checks bundling. Run tests separately.

[Storybook's React configuration](../.storybook/main.ts) uses the TypeScript path aliases and [loads the app CSS](../.storybook/preview.ts) without starting Vinext. Preview browser components here. Use `vp dev` for server behavior such as the fleet stream.

Storybook 11 uses `@typescript/typescript6` only to read component props for Controls. TypeScript 7.0 lacks that compiler API. PEC still checks code with TypeScript 7 and Effect. The [pnpm settings](../pnpm-workspace.yaml) skip esbuild’s install script and rely on the platform binary supplied by pnpm.

## Shared controls with shadcn/ui

Run `vp run storybook` and open [Shared → Button](http://127.0.0.1:6006/?path=/story/shared-button--default). The [stories](../app/ui/shared/button.stories.tsx) show one [Button](../app/ui/shared/button.tsx) with three sets of inputs. Default exercises a click, Outline changes the appearance and Disabled checks the native disabled state. Storybook runs the interaction checks when you open those stories. The static build and `vp test --run` do not execute them.

[components.json](../components.json) selects Base UI with the Nova style and neutral colors. The component source lives in `app/ui/shared/`. Use semantic tokens such as `bg-primary` and `text-primary-foreground` so [global CSS](../app/globals.css) can change their appearance together. The `.dark` class activates the dark tokens. The final palette and typography remain open.

Before adding a shared control, check whether it already exists. Run `vp exec shadcn info` to inspect the configuration and `vp exec shadcn add <name>` to add a registry component. Review the generated files and dependencies, preserve local edits and add a colocated story. Keep custom components local until another screen needs them.

## Effect

Before writing Effect code, read `node_modules/effect/AGENTS.md` and the [pipeline convention](rules.md#effect-pipelines). Use Effect 4 to describe work and model failures in the type system. The runtime dependency is `effect`. The development dependency `@effect/tsgo` adds [Effect checks](rules.md#effect-checks) to `vp check`.

During installation, `prepare` patches the local TypeScript, Oxlint and TSRS tools. Vite+ uses TSRS for type-aware linting. If install scripts were skipped, run `vp run prepare` before checking the project. When upgrading these tools, verify patch compatibility with a frozen install and `vp check`.

## Check a change

| Command                                 | Purpose                                                                          |
| --------------------------------------- | -------------------------------------------------------------------------------- |
| `vp check`                              | Check formatting, lint and types.                                                |
| `vp check --fix`                        | Apply automatic fixes and review the resulting diff.                             |
| `ast-grep scan`                         | Check structural patterns across the working tree.                               |
| `ast-grep test --skip-snapshot-tests`   | Check the valid and invalid rule examples.                                       |
| `vp test --run`                         | Run the application test suite once. Use `vp test` for watch mode in a terminal. |
| `python3 -B scripts/test_timetables.py` | Check the timetable importer separately with Python 3.11+ and time zone data.    |
| `vp run build:storybook`                | Check the component catalog build.                                               |
| `vp build`                              | Build the application in `.vinext/build/`.                                       |

See [engineering rules](rules.md) for limits and examples. The hooks check staged files, rule examples when relevant, all application tests and the message. Run `pre-commit run application-tests --all-files` to try the test hook on the working tree. Run the production build separately.

## Review and commit

To enable the local draft in a fresh checkout, first check `git config --get commit.template`. If no template is configured, run the following from the root of a regular clone. The draft stays inside Git's local directory.

```sh
git config --local commit.template .git/.gitmessage
```

The [prepare-commit skill](../.agents/skills/prepare-commit/SKILL.md) writes a draft when work is ready for review. It can include unstaged changes. Compare the draft with `git diff --cached` after staging. Refresh it if the selection changes. The [show-me skill](../.agents/skills/show-me/SKILL.md) shows a change directly in the terminal. Ask “show me the last change” for a compact diff or “show me how replay works” for a call tree or flow diagram.

1. Review and stage the intended files. If automatic fixes stop the commit, inspect and stage those changes before retrying.
2. Use uppercase `C` in LazyGit or run `git commit` to open the configured editor. Git aborts if the template is unchanged.
3. Edit the message and replace the leading `-` on the ownership line with `x` when you accept the change. In Neovim, use `:wq` to save or `:cq` to cancel. Commitlint validates the message format. Ownership is a human convention.
4. Check `git status --short` after committing. The local template persists until refreshed.

## Local task board

Use Backlog.md 1.57.4 to manage tasks. Run `backlog board` for terminal Kanban or `backlog browser` for the local task editor. [Backlog settings](../.backlog/config.yaml) disable automatic commits and remote operations. Manage task records through the CLI or task editor. Link relevant source paths in the task and see the [architecture guide](architecture.md) for a walkthrough.

## Passenger walkthrough

Run `vp dev` with the [local timetables](railway-data.md#prepare-a-local-timetable) for the fleet date. A new page starts at the mainland overview with an empty draft and no selection or filters.

| Action                                             | Expected result                                                                                                                                                                                                 |
| -------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Press `/` outside a text field and type `chamartn` | Train stops finds Chamartín. Arrow keys move between matches. Enter or a click opens the station board, closes Filters and centers the station if coordinates are available.                                    |
| Use the upper-left map icon or press `F`           | Choose a service and watch the map, chips and totals change immediately. Done or Escape keeps your choices.                                                                                                     |
| Select the footer total, late count or worst delay | Clear filters, toggle late trains or center the most delayed matching train. Remove active filter chips in the footer. The late toggle preserves advanced filters. Scroll the chips sideways on narrow screens. |
| Open **Alerts** with live data                     | Inspect official Renfe Cercanías notices. Choose one to see available coverage and select **Ask AI** to attach the notice. This does not send a question.                                                       |
| Explore the delay bar                              | Teal means early or on time. Yellow, orange, red and dark red indicate 1–5, 6–15, 16–30 and over 30 minutes. Gray means unknown.                                                                                |
| Press `+` or `-`                                   | Zoom the map. Station circles appear from zoom 9 and labels from 11.                                                                                                                                            |
| Select a train, then a stop                        | A unique next stop anchors earlier and upcoming stops. The station replaces the train card. Switch between departures and arrivals. Select a linked live train to return to its journey.                        |
| Open AI assistant on a phone                       | The gear beside the assistant title opens Model settings. Escape closes settings and keeps the draft. Selecting a station updates the context and preserves the draft. Sending requires a configured model.     |
| Drag or tap the handle on a narrow map             | The card expands or collapses above the map controls.                                                                                                                                                           |
| Press Escape or Home outside a text field          | Escape dismisses the active view. Home also clears filters and restores the overview. In Train stops, Escape clears the query first and then closes Filters.                                                    |

The header and footer share a 48 px height. Each footer metric is a single-line 28 px pill. On small screens with active filters, the pills keep their accessible names while showing just their values. With filters active, the train count shows how many match out of the full fleet. On narrow screens with filter chips, the count uses a slash to leave room for removing filters.

On desktop, the 36 px single-line question box and its 12 px caption align with the map footer. Longer drafts grow upward. Selecting a train, station, single line or alert via **Ask AI** adds a removable context chip above the input. The AI warning and active model name stay below it. The send arrow stays disabled for blank questions and while waiting for a reply.

The Filters panel opens to the right of its icon. Expand **Train stops** to find a station by name or code. Only one section opens at a time. Pressing `/` opens Train stops and focuses the field. This keeps the current train filters intact. Use the Service, Line and Delay checkboxes to narrow the map. Any selected value within a field matches, and different fields must all match. Remove a footer chip to undo one choice.

**Map visibility** toggles train markers, station markers, railway lines and station names independently. Hiding markers leaves the filtered totals intact. **Reset** clears all filters and restores these layers. **Home** also resets the camera.

Station lookup, filtering and station boards use local data. Selecting a train still uses the shared journey service. The assistant reads public model settings on page load. Without a complete server or tab configuration, **AI not configured** appears and the chat controls are dimmed and disabled. Use the **Model settings** gear beside **AI assistant** to configure AI. If the settings request failed, opening the gear loads settings again. A complete configuration enables local drafting without contacting the provider. **Test connection** sends a fixed prompt using the [configured provider](assistant.md#configure-a-provider). Reloading clears drafts, conversation and tab credentials.

With a configured provider, send “Remember the word otter” and follow up with “Which animal did I mention?” in the same tab. Check that the second `POST /api/chat` includes the first pair and the first request from a second tab has empty history. Block the request in browser developer tools to check that the draft returns after a failure. Never share a network capture containing credentials or messages.

To check **Clear conversation**, start with an empty tab. The trash icon should appear beside settings after sending. It shares the clear action with Ctrl+Shift+O. Select a train, type a draft and clear the chat. The draft and selection should remain. Click **Undo** within five seconds to restore the previous messages. Clear again during a reply and send a new question immediately. Verify that the new request has empty history and that the cancelled reply cannot overwrite it. On a phone, open the drawer and check that **Undo** disappears after five seconds.

[The chat runtime](../app/backend/runtime/chat.ts) reuses the connection check’s [provider URL policy](assistant.md#bring-a-token-for-one-tab), disables tracing and supplies a request-scoped Effect language model. Both adapters are pinned to the same version as Effect. [The pipeline](../app/backend/pipelines/answer-chat.ts) creates an Effect `Chat` for this request and calls `chat.streamText` with the same toolkit for both providers. At most four model generations share a 60-second timeout. The [OpenAI-compatible adapter](../app/backend/operators/intelligence/effectful/provider/implementations/openai/stream.ts) rewrites a standalone `[DONE]` line from the Gemma gateway as `data: [DONE]` so the SSE parser sees the end of the response.

The browser reads newline-delimited JSON over the same POST. Each `{"delta":"…"}` extends the reply. The [browser reader](../app/ui/control-center/read-answer.ts) also receives usage counts, sources and map actions. It applies a map action only on completion and uses the local confirmation when available. Only a normal provider stop emits `{"done":true}`. EOF alone, a token limit or a timeout leaves the question available for retry. The handler excludes provider metadata and reasoning. The model receives the local tool definitions. The browser never receives raw tool events. Only the server contacts the [approved Trenalia MCP endpoint](railway-data.md#trenalia-lookups), through the railway queue on cache misses.

Run `vp test --run app/backend/runtime/railway-tools.test.ts` for simulated OpenAI-compatible and Anthropic streams. For a manual check, start a recording and ask “Which trains are running late?” Compare the answer with the unfiltered map at the same snapshot time. Check that the answer identifies the recording. A tool request needs a second model generation to explain its result. An ordinary reply can stream in one.

Select a train and ask “Where is my train?” Compare the report with the card. In a second tab select a station and ask “Which trains stop here next?” Compare with the live next-stop list. Remove the chip and verify the next request omits `selection`. Earlier turns retain their question and answer text, including any visible context label. Only the current request can carry a structured selection key.
