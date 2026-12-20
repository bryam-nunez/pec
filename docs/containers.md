# Run PEC with Docker Compose

Install Docker with Compose v2. From the repository root, [prepare the basemap](development.md)
and [generate timetable indexes](railway-data.md#prepare-a-local-timetable) on the host.
Verify the map and start the stack.

```sh
sh scripts/basemap.sh verify
docker compose up --build --wait
```

Open [PEC](http://127.0.0.1:3000/) or [Monitoring](http://127.0.0.1:3000/monitoring).
Set `PEC_PORT` to change the localhost port. Stop with `docker compose down`.

## Runtime configuration

To enable the assistant with the [server settings](../README.md#test-an-ai-connection),
pass the ignored local file to Compose.

```sh
docker compose --env-file .env.local up --build --wait
```

Compose forwards only the listed AI variables. The build context excludes environment
files, Git history, local recordings and generated assets. Keep the Docker host private.
Anyone with Docker access can inspect runtime environment variables. PEC has no login.

## What runs

- The application image uses Ubuntu latest and Node 24.15.0. The build installs
  dependencies from the frozen lockfile and runs the production build. The server
  runs as UID 1000. Allow this user to read the mounted assets.
- NGINX exposes only localhost, serves the archive with HTTP byte ranges and the
  overview GeoJSON, and forwards other requests without buffering streamed replies.
- Both mounts are read-only. Missing maps prevent map rendering. Missing timetable
  files limit local stop resolution. Update the host files without rebuilding the image.
  Restart PEC after replacing track graphs cached in memory.

Use `docker compose ps` and `docker compose logs pec` to diagnose startup.
The health check confirms that PEC serves the page. Upstream railway data and
model availability are separate checks.
