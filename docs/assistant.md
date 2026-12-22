# AI assistant

Use the map without a model, or connect a provider to ask questions and change the map in the current tab. The **ES** or **EN** button changes the interface and the language requested for new replies. Existing messages keep their original wording.

## Configure a provider

Both [Docker Compose](containers.md) and [local development](development.md#local-installation) support the same two choices. Use [a tab token](#bring-a-token-for-one-tab) for a quick test or [a server profile](#server-profile) to supply defaults at startup. You can explore trains, stations and notices with the assistant disabled.

Choose a model that supports **streaming and tool calls**. PEC supports OpenAI-compatible Chat Completions and Anthropic-compatible Messages. Use HTTPS base URLs including the version, without credentials, query strings, fragments or the final operation path.

| `PEC_AI_PROVIDER` | Example base URL              | Path PEC appends    |
| ----------------- | ----------------------------- | ------------------- |
| `openai`          | `https://provider.example/v1` | `/chat/completions` |
| `anthropic`       | `https://provider.example/v1` | `/messages`         |

For development, create a Git-ignored `.env.local` at the repository root and restart `vp dev` after changing it. For [Docker Compose](containers.md#runtime-configuration), pass the file explicitly. For other deployments, inject variables when starting the server. Keep tokens out of images and browser-prefixed variables.

### Server profile

Replace all example values with your provider's details. The display name and model ID are both required. The name appears in the composer. The ID goes to the provider.

```dotenv
PEC_AI_PROVIDER=openai
PEC_AI_URL=https://provider.example/v1
PEC_AI_NAME=MyModel
PEC_AI_MODEL=provider-model-id
PEC_AI_TOKEN=replace-with-your-token
```

Open the gear beside **AI assistant** and choose **Server**. The browser receives the profile details without the token. Anyone who can reach PEC can use that server account, so keep the installation private.

### Bring a token for one tab

On a fresh installation, open **Model settings** using the gear beside **AI assistant**. Choose OpenAI Chat Completions or Anthropic Messages, enter your trusted provider’s public HTTPS base URL, model ID, display name and token, then select **Test connection**. No environment file or restart is required. Editing the URL clears the token. The token stays in tab memory until cleared or reloaded and passes through PEC for requests. Other tabs do not inherit it.

By default, connection tests and chat reject private and local addresses, including DNS results, and refuse redirects. Keep PEC private. Anyone with access can otherwise direct model requests to public HTTPS services from this server.

To restrict the choices or explicitly trust an internal HTTPS gateway, set `PEC_AI_URL` or configure a comma-separated list on the server.

```dotenv
PEC_AI_ALLOWED_URLS=https://first.example/v1,https://second.example/v1
```

With either URL setting populated the form shows a dropdown of valid configured URLs only. If a server profile exists, select **This tab · own token** to use your own credentials.

### Verify the connection

**Test connection** sends only “Reply with OK.” A successful check confirms text generation and closes the settings dialog. A failed check keeps it open with the reason. Switching languages preserves your profile, conversation and draft in the same tab. If a check or chat request fails, **Reconnect** tests the current profile without resending the question. You can edit the credentials using the gear. Next, ask “Which trains are running late?” to exercise streaming and a railway tool.

| Symptom                         | Check                                                                                                                             |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| AI not configured               | Open the gear. Check the provider URL, display name, model ID and token. Restart the server after changing environment variables. |
| Token rejected                  | Verify that the token belongs to the selected endpoint and can access that model.                                                 |
| Provider rate limit reached     | Wait before retrying. One question may require several model calls.                                                               |
| Text test passes but chat fails | Confirm the model supports streaming tool calls and the proxy forwards streaming responses.                                       |

## Ask about the map

Click the conversation to focus the composer. Press Enter to send or Shift+Enter for another line. A chip above the composer includes the selected train, station, line or notice. Remove it to omit that attachment. Earlier messages may still mention it.

### Revisit a message

Use **Retry** under a question or answer to ask again with the original attachment and earlier conversation. **Edit** expands the question in place with the cursor at the end. Press **Shift+Enter** for a new line. Choose **Send** or press **Enter** to replace that exchange and all later messages. Choose **Cancel** or press **Escape** to keep them. If the reply fails, the original conversation returns. Your unsent draft stays in the composer. **Copy** copies one message, preserving Markdown in text answers.

For example, ask “How many late trains in Madrid?” and edit Madrid to Barcelona. PEC replaces the Madrid radius with the Barcelona radius and keeps the late filter. The reply records the count when requested. The map keeps updating, so retry to refresh the count.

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

Try **“Which trains are running late?”** with a model that supports streaming tool calls. PEC can send the provider a network-wide [delay summary](railway-data.md#how-does-the-assistant-access-railway-data) from its latest snapshot, independent of your map filters. It includes the report time, counts and up to ten most delayed trains with service, train number, endpoints and delay. A missing train in this list could still be late. Recorded data describes the replay.

Select a train and ask **“Where is my train?”** The provider can receive that train’s reported position, observation time, service, endpoints, next stop, delay and available stop list. Select a station and ask **“Which trains stop here next?”** The provider can receive the count and up to ten matching reports. These reports do not establish arrival order. Select one line and ask **“How many trains on this line are late?”** The answer covers all regions sharing the label.

You can also ask **“Where is train 05668?”**, **“How many trains are over 30 minutes late?”** or **“Which destinations have several late trains?”** Keep leading zeroes in train numbers. A shared destination alone cannot establish an incident or a common cause.

Open **Alerts** in the footer for official Renfe Cercanías notices. Choose one to read the original message and highlight matched stations and service lines. **Ask AI** attaches that notice to your next question. The assistant checks that the notice is still active. A dash means coverage is unavailable or loading. The count excludes patterns detected from train delays. Ask **“Can you see a pattern across all alerts?”** to compare recurring topics and stations across all current notices.

Ask **“Where are several trains heavily delayed?”** to find stations reported as the next stop by at least two trains over 15 minutes late. This is a signal for investigation. Ask **“Are there official notices for Madrid?”** separately for [Renfe Cercanías notices](https://data.renfe.com/es/dataset/incidencias-avisos). Coverage is limited and a missing match cannot rule out disruption.

Ask **“How many late trains in Barcelona?”** to count trains reporting a positive delay within 25 km of the local station center. The map applies the same filters and the nearest ten matches appear in chat. The count excludes unknown delays.

Try **“Trains around Madrid”** for a live 25 km radius around Atocha, **“Select train 05668”** for the train card or **“How are the maps implemented in PEC?”** for a cited explanation of MapLibre. Ask **“How have delays changed over 15 minutes?”** for aggregate samples since the last connection, up to an hour. Passenger guidance covers [delay claims](https://www.renfe.com/es/es/ayuda/compromiso-puntualidad) and [accessibility assistance](https://www.renfe.com/es/es/viajar/informacion-util/servicio-de-asistencia/que-es).

Ask **“Which train is furthest from Madrid?”** to compare every current position with Madrid-Atocha. For **“Which train is furthest from Madrid central station?”** choose a station in the reply to run the comparison. Select an underlined train number in an answer to open its map card. Only current train numbers are interactive.

Ask **“What were last month’s delay statistics?”** for [RadarDeTrenes punctuality](https://radardetrenes.com/puntualidad) across Renfe departures. PEC uses the last 30 completed days and reports the dates. The provider also supports 7 and 90 completed days.

Ask **“How does PEC verify scheduled stops?”** for a cited explanation from the local railway guide. The provider can receive up to three relevant passages. Guide references open the relevant GitHub heading and source files. Retrieval uses bundled documentation and makes no GitHub requests. PEC has no official operating manuals.

### Ask Trenalia

Try “Which incidents affected the most trains in the last seven days?” or “What weather risks are near railway tracks?” PEC uses a single [read-only Trenalia integration](railway-data.md#trenalia-lookups). Only approved parameters reach that server. Chat text and model credentials stay out of MCP requests. Large responses may be sampled.

Keep collision estimates separate from official alerts. A nearby reported incident does not establish a collision or its cause. An unavailable lookup leaves the answer unknown. Never use these estimates for safety decisions.

## Conversation and privacy

Each tab keeps its conversation in memory. PEC processes messages for the current request without saving a server-side chat history. Tabs share cached railway data and aggregate application metrics. Map commands affect only the requesting tab.

The configured model provider receives the question, up to eight previous completed turns, relevant context and tool results. The provider has its own retention policy. Only enable a provider you trust with this information.

- Questions can contain up to 4,000 characters including the attachment label. Each answer has a 60-second budget, up to four model generations and up to six tool calls. Repeated identical calls stop the loop.
- Replies stream as Markdown. Code blocks and HTML display as text. PEC keeps model-provided links and images inert. Registered guide references and live train numbers are interactive.
- Only completed answers enter history. If a stream breaks, the draft remains available for retry. Check [monitoring](monitoring.md) for failed answers and time to first text.
- Press **Ctrl+Shift+O** or use the trash button to stop the current reply and clear this conversation. The draft, settings and map selection stay in place. **Undo** restores completed turns for five seconds, unless you send another message first.
- Reloading, switching configuration sources or editing connection settings clears history. Review your draft before changing providers. Clearing a tab cannot recall messages already sent.

See [how a tab gets a reply](architecture.md#how-a-tab-gets-a-reply) for the request path and [railway data](railway-data.md#how-does-the-assistant-access-railway-data) for tool coverage and evidence limits.
