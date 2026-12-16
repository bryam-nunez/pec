# PEC architecture

PEC is a deployable [proof of concept](../assignment.md) for monitoring Spain’s railway network. The map is the main workspace. A right-hand assistant panel supports investigation without covering the map. Show a quiet network summary by default and reveal detail when the operator selects a train or incident.

**Current checkout.** The [page](../app/page.tsx) renders the [control center shell](../app/ui/control-center/control-center.tsx). The header and status bar frame the map on the left. The assistant occupies the full height of the right column. On narrow screens the assistant follows the map. The [example route](../app/api/hello/route.ts) and its [smoke test](../app/api/hello/route.test.ts) remain independent of the shell. Railway data, map interactions and chat are future work.

## Where does a change belong?

Follow the data on the server and the screen in the browser. Add each file or directory when its first use arrives.

```text
app/
├── layout.tsx, page.tsx, globals.css
├── api/                      HTTP routes
├── interfaces/               Data shared across the network boundary
├── backend/
│   ├── ingestion/            Connect, validate and normalize provider data
│   ├── operators/            Composable processing steps
│   └── pipelines/            Order steps and coordinate their execution
└── ui/
    ├── shared/               Reusable controls, including shadcn/ui
    └── control-center/
        ├── header/
        ├── railway-map/
        ├── assistant/
        └── network-status/
```

Vinext keeps the React page and HTTP handlers in one Vite+ project. Keep the route files thin. A route translates an HTTP request into a pipeline call and returns the result. If an event needs dispatching inside a pipeline, keep that decision there until several pipelines need the same routing logic.

## Follow one fleet update

```text
Provider → ingestion → fleet pipeline → API → browser state → map
                            │                     │
                      calls operators       selected train ID
```

Suppose train 03112 is selected. Its delay changes from 5 to 17 minutes.

1. **Ingestion** validates the provider snapshot and converts the delay to the agreed unit. The server owns the upstream connection, retry policy and provider limits. Opening another browser tab should reuse the feed.
2. **The pipeline** runs operators in order. A pure operator calculates a delay from supplied times. An effectful operator can persist an observation. Use Effect to make external dependencies and possible failures explicit. Pass the observation time into pure calculations.
3. **The API** sends the updated snapshot using the shared interface. The browser keeps the latest snapshot separately from the selected ID.
4. **The UI** looks up 03112 in the new snapshot. The details now show 17 minutes without a second click. If the feed stops, show when the last update arrived and mark stale data. An unavailable feed and a valid empty fleet need distinct displays.

The provider, refresh policy and stale-data threshold remain open. Check rate limits and attribution before connecting a live source.

## Keep the interface stable

Use Effect Schema for shared runtime validation and inferred TypeScript types. Define identifiers, units, timestamps and failure cases when they first cross the API. For example, changing a delay from seconds to minutes can silently break a numeric field. Name the unit and test a known conversion, such as 300 seconds to 5 minutes.

These are the intended import directions between areas. Each area can also use its own files.

| Area          | May import from           |
| ------------- | ------------------------- |
| `api/`        | `backend/`, `interfaces/` |
| `backend/`    | `interfaces/`             |
| `ui/`         | `interfaces/`             |
| `interfaces/` | No other PEC area         |

The browser talks to routes over HTTP. Keep provider clients, credentials and model integrations on the server. Shared schemas must be safe to load in the browser.

**Enforcement today.** Oxlint checks the table against direct import paths. Put deterministic steps in `backend/operators/pure/` and steps that perform I/O in `backend/operators/effectful/`. A pipeline can call both. The [boundary checks](rules.md#application-boundaries) catch specific imports and calls. Review indirect dependencies and changes to the meaning of shared fields separately.

## Grow the UI through examples

Start with simulated snapshots that satisfy the same interface as live data. The UI can then evolve before ingestion is connected. Keep user choices such as selection and panel visibility in UI state. Derive counts and visible trains from the current snapshot and filters.

- Start with `railway-map.tsx`. When it owns a train layer and controls, promote it to `railway-map/`. Move its tests and stories with it. Apply the same rule to a pipeline that gains supporting files.
- Keep a custom marker close to its map. Move a custom control to `ui/shared/` once another screen needs it. Place reusable shadcn/ui controls there from the start.
- Write Storybook stories for independently meaningful components and critical scenarios across the control center. Cover a selected marker in isolation, then show what happens to that selection during a stale feed and recovery. Let the parent story cover small internal details.
- Use semantic theme tokens for colors and surfaces. Give custom map layers the same meanings. Validate layout, contrast and interactions early with a neutral theme. Choose the final visual identity later.
