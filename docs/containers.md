# Run PEC with Docker Compose

[Compose](../compose.yaml) starts the application and an NGINX proxy on the same host. Only the proxy publishes a port, bound to localhost. PEC has no login. Use a private installation for one person.

## Prepare the host

Install Docker with Compose v2. Run the following from the repository root. The image excludes the map and timetable data. Prepare them **on the host** so that rebuilding the application does not require another map download.

1. For a fresh checkout, follow [basemap setup](development.md#provision-the-spain-basemap), including the Vite+ dependencies. If you already have the five matching files in `maps/`, skip the download.
2. For station boards and scheduled stops, [generate the Renfe indexes](railway-data.md#prepare-a-local-timetable) in `timetables/`. You can start with an empty directory for live reports only.
3. Check that the host files are readable by the container. PEC runs as UID 1000.

```sh
mkdir -p timetables
sh scripts/basemap.sh verify
docker compose config --quiet
docker compose up --build --wait
```

Open [PEC](http://127.0.0.1:3000/) and check the map and latest update time. The health check verifies that the application serves the page. It does not check map coverage, live data or model access.

## Runtime configuration

To use an [AI provider](assistant.md#configure-a-provider), create the ignored `.env.local` on the host. Pass it explicitly to Compose. To change the port, set `PEC_PORT` in the same file or in your shell.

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
