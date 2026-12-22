# Run PEC with Docker Compose

[Compose](../compose.yaml) starts the application and an NGINX proxy on the same host. Only the proxy publishes a port, bound to localhost. PEC has no login. Use a private installation for one person.

## First run

Install Docker with Compose v2 on x86-64 or ARM64. In the repository root, run

```sh
docker compose up
```

Wait for NGINX to start, then open [PEC](http://127.0.0.1:3000/). On a fresh checkout the [setup service](../scripts/setup-data.sh) needs network access and about 5 GB of temporary space for the map in addition to Docker images. It runs before PEC and exits successfully once both datasets are ready.

- **Map** — setup checks the archive and four railway layers against the [pinned checksums](../scripts/basemap.lock.json). If needed, it extracts the region from Protomaps, builds the layers and verifies them before installation. The resulting archive is about 2.2 GB.
- **Timetables** — when today's Madrid index is missing or invalid, setup downloads both Renfe GTFS feeds and prepares seven daily indexes. Data by [Renfe](railway-data.md#prepare-a-local-timetable), CC BY 4.0. For a continuously running stack, run `docker compose run --rm setup` when coverage expires.

Files persist in `maps/` and `timetables/` beside `compose.yaml`. Only setup mounts these directories for writing. The application and proxy retain read-only access. Rebuild with `docker compose up --build` after pulling changes. The PEC health check verifies page availability only.

If setup exits with an error, inspect `docker compose logs setup`, correct the cause and rerun `docker compose up`. For an expired Protomaps build, [restore a matching backup or update the snapshot](development.md#provision-the-spain-basemap). Rebuild after changing the lockfile.

## Runtime configuration

You can [connect an AI provider in the browser](assistant.md#bring-a-token-for-one-tab) immediately. To supply a server profile or restrict provider URLs instead, create the ignored `.env.local` on the host. Pass it explicitly to Compose. To change the port, set `PEC_PORT` in the same file or in your shell.

```sh
docker compose --env-file .env.local up --build --wait
```

The [build context](../.dockerignore) excludes environment files, recordings and Git history. Compose forwards only the six listed AI variables into the app. Anyone with Docker access may inspect runtime environment variables.

## Check a running stack

| Symptom                              | Check                                                                                                     |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------- |
| The page does not load               | Run `docker compose ps` and `docker compose logs pec web`. Check the published port.                      |
| The browser shows an empty map       | Verify `maps/` and check for WebGL support. Run the range request below and expect HTTP 206.              |
| The map loads but trains are missing | Check the timestamp, outbound network access and **Connections** in [monitoring](monitoring.md).          |
| Scheduled stops are missing          | Check that the timetable files cover the observation date in Madrid and that the container can read them. |

```sh
curl -sS -D - -o /dev/null --range 0-127 http://127.0.0.1:3000/maps/spain.pmtiles
```

The [proxy](../nginx.conf) serves the PMTiles archive and overview GeoJSON directly, and forwards other requests without buffering streamed answers or fleet updates. PEC reads detailed track graphs and timetables from read-only mounts. After updating the host's track files, restart the application with `docker compose restart pec` to reload in-memory graphs.

The [Dockerfile](../Dockerfile) builds with the frozen lockfile and packages the application on Ubuntu latest with Node 24.15.0. The runtime includes [the MIT license](../LICENSE) at `/pec/LICENSE`. Stop the stack with `docker compose down`. The host files remain in place. In-memory measurements and caches are cleared.
