# PEC

PEC is a self-hosted railway map for exploring live trains, stations and delays across Spain.

Use **ES** beside the theme button for Spanish or **EN** to return to English. PEC remembers the choice in this browser. Switching updates controls, monitoring and future assistant replies while keeping the map, filters, draft and previous messages in place. Station names, official notices and provider attribution retain their original wording.

## Deployment model

[Run PEC with Docker Compose](docs/containers.md)

**One installation serves one person.** Whether you run PEC locally, in a container or in the cloud, keep access private. PEC has no user accounts or isolation between users. Anyone with access to the installation should be treated as its owner.

PEC requires no database. The server keeps the current fleet and lookup caches in memory. Restarting clears that state. Local files such as maps, timetables and saved recordings remain available as long as their storage persists.

## Test an AI connection

Without a configured provider, the assistant shows **AI not configured** and disables drafting. Clearing the tab token disables drafting again and keeps the existing draft.

Click the **Model settings** gear beside **AI assistant**. Choose the server configuration or enter a display name and token for this tab. **Test connection** sends only “Reply with OK.” through PEC. A successful response verifies the model can return text. The connection test never sends your conversation.

For local development, set these variables in the Git-ignored `.env.local` and restart `vp dev`. For a production server or container, inject them at runtime. Keep tokens out of client-prefixed variables and images.

```dotenv
PEC_AI_PROVIDER=openai
PEC_AI_URL=https://provider.example/v1
PEC_AI_NAME=gemma4
PEC_AI_MODEL=ggml-org/gemma-4-31B-it-GGUF:Q4_K_M
PEC_AI_TOKEN=
```

Use the provider's HTTPS base URL including the version. PEC appends `/chat/completions` for `openai` or `/messages` for `anthropic`. Set both `PEC_AI_NAME` and `PEC_AI_MODEL`. The assistant shows the display name and sends the model ID to the provider. A missing or blank display name disables the server profile.

For UI-only configuration, set `PEC_AI_ALLOWED_URLS` to a comma-separated list of trusted HTTPS base URLs. The server URL is already included. The UI can select only those destinations. A custom token stays in the tab's memory until cleared or reloaded and passes through PEC for checks and chat. The server token never goes to the browser. Anyone with access to PEC can send messages and run checks against the server account, so keep the installation private.

## Chat with the configured model

Click or tap anywhere in the conversation to start typing. Drag across a message to select text. Press Enter or click the arrow to send. Shift+Enter adds a line. A visible chip includes its label in the question. For a train, station or line, the tab also sends its identifier to PEC for this request. Remove the chip to omit both. Earlier messages may still mention it.

### Change the map in chat

| Ask                                                         | What changes in this tab                                                                |
| ----------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| “One to five minutes late only”                             | Selects delays from 1 through 5 minutes, including both endpoints.                      |
| “Only AVE and Alvia trains over 30 minutes late”            | Matches either service and the specified delay.                                         |
| “Also include line C2” or “Remove C2”                       | Edits a selection without clearing other filter groups.                                 |
| “Show trains from Cádiz to Sevilla”                         | Filters by reported endpoints. Use the exact labels for the current fleet.              |
| “Open Madrid Chamartín” or “Only trains stopping at Atocha” | Opens a station card or filters by stop. Use the station code if the name is ambiguous. |
| “Hide station names and railway lines”                      | Changes visibility without clearing filters. Trains and stations can also be toggled.   |
| “Which lines are available?” or “What filters are active?”  | Lists choices or current settings from this tab.                                        |
| “Show all trains” or “Reset filters and layers”             | Clears filters only, or also restores all four layers.                                  |

The supported delay bands are on time or early, 1–5, 6–15, 16–30, over 30 minutes, and unknown. “Running late” covers all positive delays. A completed answer applies the change. Cancelling leaves the map alone.

### Ask about railway data

Try **“Which trains are running late?”** with a model that supports streaming tool calls. PEC can send the provider a network-wide [delay summary](docs/railway-data.md#how-does-the-assistant-access-railway-data) from its latest snapshot, independent of your map filters. It includes the report time, counts and up to ten most delayed trains with service, train number, endpoints and delay. A missing train in this list could still be late. Recorded data describes the replay.

Select a train and ask **“Where is my train?”** The provider can receive that train’s reported position, observation time, service, endpoints, next stop, delay and available stop list. Select a station and ask **“Which trains stop here next?”** The provider can receive the count and up to ten matching reports. These reports do not establish arrival order. Select one line and ask **“How many trains on this line are late?”** The answer covers all regions sharing the label.

You can also ask **“Where is train 05668?”**, **“How many trains are over 30 minutes late?”** or **“Which destinations have several late trains?”** Keep leading zeroes in train numbers. A shared destination alone cannot establish an incident or a common cause.

Open **Alerts** in the footer for official Renfe Cercanías notices. Choose one to read the original message and highlight matched stations and service lines. **Ask AI** attaches that notice to your next question. The assistant checks that the notice is still active. A dash means coverage is unavailable or loading. The count excludes patterns detected from train delays. Ask **“Can you see a pattern across all alerts?”** to compare recurring topics and stations across all current notices.

Ask **“Where are several trains heavily delayed?”** to find stations reported as the next stop by at least two trains over 15 minutes late. This is a signal for investigation. Ask **“Are there official notices for Madrid?”** separately for [Renfe Cercanías notices](https://data.renfe.com/es/dataset/incidencias-avisos). Coverage is limited and a missing match cannot rule out disruption.

Try **“Trains around Madrid”** for a live 25 km radius around Atocha, **“Select train 05668”** for the train card or **“How are the maps implemented in PEC?”** for a cited explanation of MapLibre. Ask **“How have delays changed over 15 minutes?”** for aggregate samples since the last connection, up to an hour. Passenger guidance covers [delay claims](https://www.renfe.com/es/es/ayuda/compromiso-puntualidad) and [accessibility assistance](https://www.renfe.com/es/es/viajar/informacion-util/servicio-de-asistencia/que-es).

Ask **“Which train is furthest from Madrid?”** to compare every current position with Madrid-Atocha. For **“Which train is furthest from Madrid central station?”** choose a station in the reply to run the comparison. Select an underlined train number in an answer to open its map card. Only current train numbers are interactive.

Ask **“What were last month’s delay statistics?”** for [RadarDeTrenes punctuality](https://radardetrenes.com/puntualidad) across Renfe departures. PEC uses the last 30 completed days and reports the dates. The provider also supports 7 and 90 completed days.

Ask **“How does PEC verify scheduled stops?”** for a cited explanation from the local railway guide. The provider can receive up to three relevant passages. Guide references open the relevant GitHub heading and source files. Retrieval uses bundled documentation and makes no GitHub requests. PEC has no official operating manuals.

Use the pulse button in the main header for [AI usage and response times](#monitoring) across tabs.

A tool-assisted answer can use up to four model requests. The connection test checks basic text generation only.

Replies appear as the model generates them. Only completed answers enter conversation history. If the stream is interrupted, PEC removes the partial reply and restores your question for editing or retry. A question including its label can contain up to 4,000 characters. Each request includes up to eight previous question and answer pairs from this tab.

Assistant replies render Markdown as they stream, including lists, tables and code blocks. HTML appears as source text. Links and images stay inert, and your questions remain plain text.

Press **Ctrl+Shift+O** to start a new chat and focus the question box. You can also click the trash icon beside **Model settings** to clear this tab’s conversation and stop any reply in progress. Your draft, settings and map selection stay in place. **Undo** restores completed turns for five seconds. Sending another message ends that window immediately. Clearing the tab cannot recall messages already sent to the provider.

## Assistant privacy requirements

Each tab keeps its conversation in memory. Reloading, closing the tab, switching configuration sources or editing connection settings clears that conversation. An unsent draft survives settings changes. Review it before sending to a different provider.

The PEC server may process chat content only while handling the current request. It must never retain chat history or put prompts, replies, tool arguments or results into logs, traces, analytics or conversation caches. Shared railway caches may hold validated railway data independently of any conversation.

The configured model provider receives the messages and context needed to answer. Its retention policy is separate from PEC's. Only enable a provider you trust with that information.

PEC uses one read-only MCP server, [Trenalia](https://trenalia.org/api). Try **“Which incidents affected the most trains in the last seven days?”** Only approved railway parameters such as station codes or time windows go to Trenalia. Chat text and model credentials stay out of MCP requests. [Discovery and limits](docs/railway-data.md#trenalia-lookups) explain the queue, cache and attribution. Collision estimates are unofficial and unsuitable for safety decisions.

## Monitoring

Use the pulse button to switch to monitoring in the same tab. Click the map icon in its place or press Escape to return. Your map and chat stay mounted.
The standalone dashboard remains available at `/monitoring`.
The dashboard refreshes every 30 seconds. Choose 1, 6 or 24 hours of activity across
tabs connected to this server. All times use Europe/Madrid.

- **System** counts requests to the six application API routes, HTTP errors (400 and
  above) and time to create each response. Streaming responses count at setup.
  Dashboard polling, static files and map tiles are excluded.
- **AI assistant** counts model requests made during chat, including tool rounds.
  Provider usage reports supply input plus output tokens. Missing reports make
  totals incomplete. First text and completion timings measure the answer stream
  separately from HTTP setup. Connection tests count under the model API route.
- **Connections** shows fleet stream counts, interruptions, feed freshness and
  alert source status. Opening monitoring adds no requests to railway providers.
- **Outbound requests** compares mean queue wait with provider duration using
  Effect metrics for queued railway requests. Counters and averages cover this server
  process since startup. The time selector applies to the charts and API totals.
  Cache hits cover routes, stops, punctuality history and Trenalia lookups. A stale fallback follows
  an unsuccessful refresh and counts as a miss.
- **Runtime** shows process uptime, resident memory and JavaScript heap use.
  These measurements describe the PEC server process only.

The server keeps 1,440 one-minute buckets in memory. Restarting clears them.
The current minute is partial. Bars group 1, 6 or 24 minutes each. Timing percentiles
use histogram upper bounds. Metrics retain counts and timings only, without chat
text, train identifiers, credentials or per-tab histories.

## License

PEC is available under the [MIT License](LICENSE). Third-party software, map tiles and railway data retain their respective licenses and attribution requirements.
