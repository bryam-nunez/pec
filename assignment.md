# Continuous Assessment Submission: AI-Agentic Railway Control Center for the Spanish Rail Network

## Problem description

In October 2026, an [accident on the Spanish rail network](http://112.castillalamancha.es/112/incidentes/urda-accidente-ferroviario) brought a basic question back to the table: who sees, in real time and in an understandable way, how the network is performing? The information exists, but it is spread across different sources (train positions, delays, infrastructure incidents, operator notices), and each one is checked separately, with different formats and update rates.

Monitoring the state of the network means continuously answering questions such as: which trains are running right now and where they are, which ones are accumulating delays and whether those delays are isolated or spreading, which incidents are active and which services they affect, and which protocol or criteria apply to each situation. Doing this by hand doesn't scale: the network handles thousands of train movements a day, and a human operator cannot review every signal at once.

## Reference

As a starting point, we take [Trenes.pro](https://trenes.pro/), a website created by a young enthusiast of analog cameras and artificial intelligence. It shows an interactive map of the trains in service (AVE, Avlo, Avant, Alvia, Euromed, Intercity, medium-distance and regional), color-codes delays, lists delayed arrivals, and collects network incidents based on Adif data.

Trenes.pro shows that a useful view of the network can be built with open data. However, it is a lookup tool: it shows what is happening, but it doesn't interpret or prioritize. What's missing is a layer that detects anomalous situations, explains them, consults the applicable procedures, and proposes actions to the operator.

## Objective

Design and develop an AI-agent-assisted railway control center that helps monitor the state of the Spanish network, detects anomalies in delays and incidents, and allows natural-language queries about both the current state of the network and the procedures documentation.

## Required solution

The solution must be an application that integrates, at a minimum, the following components:

- **Data:** reading real-time and/or locally stored data that has been previously processed and cleaned for consumption by the application.
- **Agents:** one or more AI agents that analyze network data, detect relevant situations (anomalous delays, incidents affecting multiple services), and reason about them using tools. There must be clear limits on what they can answer and do (guardrails).
- **RAG:** a knowledge base of documentation (for example, manuals or operating protocols) from which the agents retrieve information to ground their answers and cite the source.
- **UI:** a user interface with a network status dashboard (map, delays, incidents, alerts) and a natural-language query mode.
- **Monitoring:** metrics for the system itself (requests, latencies, errors, model usage) and for the network data, visible in a monitoring dashboard.
- **Containers (optional):** package the application and its services so they can be run with a single command.
- **CI/CD and IaC (optional):** automate testing and deployment with a CI/CD pipeline and define the infrastructure as code. The tools covered in the course may be used.

The technology stack is your choice, as long as it is justified in the document.

## Data sources

As a suggestion, the following free railway data sources can be used, some of them in real time. It is recommended to read each API's documentation before designing the solution, especially the usage limits and attribution requirements.

- **Renfe Data (official portal):** Renfe's open data portal with various datasets and formats, including Cercanías (commuter rail) incidents and notices in GTFS-RT and JSON.
  - Portal: <https://data.renfe.com/>
- **RadarDeTrenes (REST API):** a free, public API with no key required, providing the positions of trains in service, station departure and arrival boards, and punctuality statistics.
  - Documentation: <https://radardetrenes.com/docs>
  - API: <https://radardetrenes.com/api/v1>
- **Trenalia (REST API):** Renfe and Adif open data in JSON, with an OpenAPI specification.
  - Documentation: <https://trenalia.org/api>
  - API: <https://trenalia.org/api/v1>
  - OpenAPI: <https://trenalia.org/openapi.json>
