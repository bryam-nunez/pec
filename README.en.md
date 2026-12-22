[Español](README.md) | **English**

# PEC

PEC is a self-hosted map of trains running across Spain. Find a station, follow a train, and see how late it is. The optional AI assistant can answer questions about the network and change the map in your current tab.

<table>
  <tr>
    <td><a href="docs/images/pec-en-map-dark.webp"><img src="docs/images/pec-en-map-dark.webp" width="320" alt="Railway map in dark mode"></a></td>
    <td><a href="docs/images/pec-en-map-light.webp"><img src="docs/images/pec-en-map-light.webp" width="320" alt="Railway map in light mode"></a></td>
  </tr>
  <tr>
    <td><a href="docs/images/pec-en-dark.webp"><img src="docs/images/pec-en-dark.webp" width="320" alt="Railway map in dark mode with the AI assistant listing the five most delayed trains"></a></td>
    <td><a href="docs/images/pec-en-light.webp"><img src="docs/images/pec-en-light.webp" width="320" alt="Railway map in light mode with the AI assistant listing the five most delayed trains"></a></td>
  </tr>
</table>

**[Project report in Spanish](docs/memoria.md)** · How PEC was developed, the decisions behind it and what the tests revealed.

**Designed for one person using one or more tabs.** Keep PEC private. It has no login or user isolation. The map works without an AI account or a database.

## Installation

Choose **one** of these two options. Both prepare the map and Renfe timetables.

| Option                                         | Choose it when                                                      | Open PEC at                              |
| ---------------------------------------------- | ------------------------------------------------------------------- | ---------------------------------------- |
| [1. Docker Compose](#1-docker-compose)         | **Recommended for trying PEC** without installing development tools | [localhost:3000](http://localhost:3000/) |
| [2. Local installation](#2-local-installation) | You want to edit the code and see changes as you save               | [localhost:5173](http://localhost:5173/) |

You need Git, internet access and a browser with WebGL. Allow about **5 GB of free space** for map extraction in addition to images or dependencies. The final archive takes about 2.2 GB. Later starts reuse valid data.

### 1. Docker Compose

Install Docker with Compose v2 and run these commands in a new terminal.

```sh
git clone https://github.com/bryam-nunez/pec.git
cd pec
docker compose up
```

On first launch, wait for `setup` to exit with code 0 and for `[PEC] Open http://localhost:3000` to appear. Open [PEC](http://localhost:3000/). To start again, run `docker compose up` from the `pec` directory. See the [Docker guide](docs/containers.md) to change the port or [update PEC](docs/containers.md#updates-and-releases).

### 2. Local installation

On Linux with GNU utilities, install Node.js 24, [Vite+](https://viteplus.dev/guide/) (`vp`), [PMTiles CLI 1.31.2](https://github.com/protomaps/go-pmtiles/releases/tag/v1.31.2), Python 3.11+, `tzdata`, `curl`, `jq` and `sha256sum`.

```sh
git clone https://github.com/bryam-nunez/pec.git
cd pec
vp install --frozen-lockfile
sh scripts/setup-data.sh
vp dev
```

Open the URL printed by `vp dev`, usually [localhost:5173](http://localhost:5173/). On later starts, run `vp dev`. When the seven days of timetables expire, rerun `sh scripts/setup-data.sh`. The [development guide](docs/development.md#local-installation) covers data checks and test setup.

## Try it

- Open [**Filters → Train stops**](docs/development.md#passenger-walkthrough), type a station name and press Enter. The station card shows [available timetables](docs/railway-data.md#station-boards).
- Click a numbered circle to zoom in, then choose a train. The card shows live details. [Dashed route segments](docs/railway-data.md#selected-train-path) are estimates.
- Open [**Alerts**](docs/railway-data.md#official-alerts-on-the-map) for official Renfe Cercanías notices. Coverage is limited. PEC is for passenger information and cannot establish railway safety.
- Select **ES** beside the theme button for Spanish. The pulse icon opens [application monitoring](docs/monitoring.md).
- In **Model settings** (⚙), choose the [provider API](docs/assistant.md#configure-a-provider), enter the public HTTPS URL, model ID, display name and token, then select **Test connection**. No environment variables are required. Try “How many late trains are in Madrid?” Then [edit the question](docs/assistant.md#revisit-a-message) to change Madrid to Barcelona.

## Explore the project

| Guide                                                                              | What you'll find                                               |
| ---------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| [Railway data](docs/railway-data.md) · [Journey study](docs/passenger-journeys.md) | Live feeds, schedules, route accuracy and coverage             |
| [AI assistant](docs/assistant.md)                                                  | OpenAI and Anthropic compatibility, privacy, sources and tools |
| [Architecture](docs/architecture.md)                                               | How React, MapLibre and Effect connect                         |
| [Development](docs/development.md) · [Engineering rules](docs/rules.md)            | Setup, recordings, tests and contribution checks               |

PEC uses the [MIT License](LICENSE). Third-party software, maps and railway data retain their own terms and attribution requirements.
