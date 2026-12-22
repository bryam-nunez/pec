[Español](README.md) | **English**

# PEC

PEC is a self-hosted map of trains running across Spain. Find a station, follow a train, and see how late it is. The optional AI assistant can answer questions about the network and change the map in your current tab.

**[Project report in Spanish](docs/memoria.md)** · How PEC was developed, the decisions behind it and what the tests revealed.

**Designed for one person using one or more tabs.** Keep PEC private. It has no login or user isolation. The map works without an AI account or a database.

## Quick start with Docker

From the project directory with Docker and Compose v2 installed, run

```sh
docker compose up
```

Open [PEC](http://localhost:3000/) once setup finishes. The first run downloads the Spain map (about 2.2 GB), generates railway layers and prepares Renfe timetables. Allow around 5 GB of free space for map extraction in addition to the Docker images. Later starts reuse valid data. See [container setup](docs/containers.md) for ports and credentials.

To update PEC, run `git pull --ff-only` followed by `docker compose up`. Compose rebuilds the PEC images using Docker’s cache and reuses valid data. See [updates and releases](docs/containers.md#updates-and-releases).

## Local development without Docker

You'll need Git, Node.js 24, [Vite+](https://viteplus.dev/guide/) (`vp`), [PMTiles CLI 1.31.2](https://github.com/protomaps/go-pmtiles/releases/tag/v1.31.2), `jq` and `sha256sum`. Allow about 5 GB of free space for map extraction, in addition to the project dependencies.

```sh
git clone https://github.com/bryam-nunez/pec.git
cd pec
vp install --frozen-lockfile
sh scripts/basemap.sh download
sh scripts/basemap.sh verify
vp dev
```

Open the URL printed by `vp dev`, usually [localhost:5173](http://localhost:5173/), in a browser with WebGL enabled. The map download is a one-time step. If the pinned build has expired, see [map recovery and updates](docs/development.md#provision-the-spain-basemap).

## Try it

- Open [**Filters → Train stops**](docs/development.md#passenger-walkthrough), type a station name and press Enter. Without Docker, add [Renfe timetables](docs/railway-data.md#prepare-a-local-timetable) for scheduled stops and station boards.
- Click a numbered circle to zoom in, then choose a train. The card shows live details. [Dashed route segments](docs/railway-data.md#selected-train-path) are estimates.
- Open [**Alerts**](docs/railway-data.md#official-alerts-on-the-map) for official Renfe Cercanías notices. Coverage is limited. PEC is for passenger information and cannot establish railway safety.
- Select **ES** beside the theme button for Spanish. The pulse icon opens [application monitoring](docs/monitoring.md).
- In **Model settings** (⚙), choose the [provider API](docs/assistant.md#configure-a-provider), enter the public HTTPS URL, model ID, display name and token, then select **Test connection**. No environment variables are required. Try “Show trains over 30 minutes late” or “Which train is furthest from Madrid?”

## Explore the project

| Guide                                                                              | What you'll find                                               |
| ---------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| [Railway data](docs/railway-data.md) · [Journey study](docs/passenger-journeys.md) | Live feeds, schedules, route accuracy and coverage             |
| [AI assistant](docs/assistant.md)                                                  | OpenAI and Anthropic compatibility, privacy, sources and tools |
| [Architecture](docs/architecture.md)                                               | How React, MapLibre and Effect connect                         |
| [Development](docs/development.md) · [Engineering rules](docs/rules.md)            | Setup, recordings, tests and contribution checks               |

PEC uses the [MIT License](LICENSE). Third-party software, maps and railway data retain their own terms and attribution requirements.
