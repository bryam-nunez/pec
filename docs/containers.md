# Run PEC with Docker Compose

[Compose](../compose.yaml) publishes PEC directly on the IPv4 loopback interface. Open the localhost URL below. Once Vinext is listening, PEC prints the localhost URL with the published port. Local HTTP uses no TLS certificate. PEC has no login. Use a private installation for one person.

## First run

This is the packaged option. For hot reload and local code changes, use [local installation](development.md#local-installation) instead. Docker supplies Node, the map extractor and the timetable importer.

Install Git and Docker with Compose v2 on x86-64 or ARM64. Skip the first two commands if you are already in the repository root.

```sh
git clone https://github.com/bryam-nunez/pec.git
cd pec
docker compose up
```

A successful startup looks like this.

```text
setup-1 exited with code 0
pec-1   | [PEC] Open http://localhost:3000
```

The setup container finishes its job and exits. Leave the application running and open [PEC](http://localhost:3000/) in a browser with WebGL. Use Ctrl+C to stop a foreground run, or start in the background with `docker compose up -d --wait`.

On a fresh checkout the [setup service](../scripts/setup-data.sh) needs network access and about 5 GB of temporary space for the map in addition to Docker images. It runs before PEC and exits successfully once both datasets are ready.

- **Map** — setup checks the archive and four railway layers against the [pinned checksums](../scripts/basemap.lock.json). If needed, it extracts the region from Protomaps, builds the layers and verifies them before installation. The resulting archive is about 2.2 GB.
- **Timetables** — when today's Madrid index is missing or invalid, setup downloads both Renfe GTFS feeds and prepares seven daily indexes. Data by [Renfe](railway-data.md#prepare-a-local-timetable), CC BY 4.0. For a continuously running stack, run `docker compose run --rm setup` when coverage expires.

Files persist in `maps/` and `timetables/` beside `compose.yaml`. Only setup mounts these directories for writing. The application retains read-only access. The PEC health check verifies page availability only.

If setup exits with an error, inspect `docker compose logs setup`, correct the cause and rerun `docker compose up`. For an expired Protomaps build, [restore a matching backup or update the snapshot](development.md#provision-the-spain-basemap). Rebuild after changing the lockfile.

## Updates and releases

When upgrading from the NGINX setup, run `docker compose down --remove-orphans` once before starting the new stack. This frees the port held by the old `web` container. The downloaded data stays on disk.

Run these commands in the same checkout you used to start PEC. Include the same `--env-file` option if you used one previously.

```sh
git pull --ff-only
docker compose up -d --wait
docker compose images
```

Git updates the source. On each `up`, [Compose](https://docs.docker.com/reference/compose-file/services/#pull_policy) builds both PEC images from that checkout and Docker reuses unchanged layers. Compose replaces containers when their image or configuration changes. A running stack does not watch GitHub. Restarting a container alone keeps its existing image.

PEC follows [Semantic Versioning 2.0.0](https://semver.org/spec/v2.0.0.html) using normal releases (`MAJOR.MINOR.PATCH`). The public contract covers the documented Compose startup commands, provider configuration, HTTP routes and event formats. Version `0.1.0` starts initial development. During `0.x`, increment the patch for compatible fixes and the minor for features or breaking changes, documenting any migration. Version `1.0.0` marks the first stable contract.

| Change after 1.0.0                | Next version from 1.2.3 |
| --------------------------------- | ----------------------- |
| Compatible fix                    | 1.2.4                   |
| Compatible feature or deprecation | 1.3.0                   |
| Breaking change                   | 2.0.0                   |

For a release, update `version` in [package.json](../package.json) and the two image tags in [compose.yaml](../compose.yaml) together. The [version checks](../scripts/version.test.ts) run in the commit test suite. They check the numeric format, matching tags and build policy. Reviewers choose the bump based on compatibility. Tag the reviewed release commit with the exact version, for example `git tag -a 0.1.0 -m "PEC 0.1.0"`. Never move a published release tag. Local Docker tags include the Compose project name and can be rebuilt from uncommitted changes. Use the Git tag to recover a release.

## Runtime configuration

You can [connect an AI provider in the browser](assistant.md#bring-a-token-for-one-tab) immediately. To supply a server profile or restrict provider URLs instead, create the ignored `.env.local` on the host. Pass it explicitly to Compose. To change the port, set `PEC_PORT` in the same file or in your shell.

```sh
docker compose --env-file .env.local up --wait
```

The [build context](../.dockerignore) excludes environment files, recordings and Git history. Compose forwards the six listed AI variables and `PEC_PORT`. For example, `PEC_PORT=8080 docker compose up` publishes [localhost:8080](http://localhost:8080/) and the [startup script](../scripts/start-container.mjs) prints that address. The internal port stays at 3000. Anyone with Docker access may inspect runtime environment variables.

## Check a running stack

| Symptom                              | Check                                                                                                     |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------- |
| The page does not load               | Run `docker compose ps` and `docker compose logs pec`. Check the published port.                          |
| The browser shows an empty map       | Verify `maps/` and check for WebGL support. Expect HTTP 206 and `Cache-Control: no-store` below.          |
| The map loads but trains are missing | Check the timestamp, outbound network access and **Connections** in [monitoring](monitoring.md).          |
| Scheduled stops are missing          | Check that the timetable files cover the observation date in Madrid and that the container can read them. |

```sh
curl -sS -D - -o /dev/null --range 0-127 http://localhost:3000/maps/spain.pmtiles
```

Setup creates hard links in `maps/public/` for the archive and overview GeoJSON. Keep this directory on the same filesystem as the source files and free of private data. Vinext serves its contents directly, including byte ranges for map tiles. PEC reads detailed track graphs and timetables from read-only mounts. After updating the host's track files, rerun `docker compose up -d --wait` to refresh the links, then run `docker compose restart pec` to reload in-memory graphs.

For a map that stalls with several windows open, see [browser connections and map checks](development.md#view-the-interactive-map).

The [Dockerfile](../Dockerfile) builds with the frozen lockfile and packages the application on Ubuntu latest with Node 24.15.0. The runtime includes [the MIT license](../LICENSE) at `/pec/LICENSE`. Stop the stack with `docker compose down`. The host files remain in place. In-memory measurements and caches are cleared.
