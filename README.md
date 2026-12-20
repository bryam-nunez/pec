# PEC

PEC is a self-hosted railway map for exploring live trains, stations and delays across Spain.

## Deployment model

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

Click or tap anywhere in the conversation to start typing. Drag across a message to select text. Press Enter or click the arrow to send. Shift+Enter adds a line. A visible chip includes its label in the question. For a train, station or line, the tab also sends its identifier to PEC for this request. Remove the chip to omit both. Earlier messages may still mention it. Ask **“Show only late trains on the map”**, **“Only on time”** (includes early trains and excludes missing delays), or **“Show all trains”** to replace the filters in this tab after a completed answer.

Try **“Which trains are running late?”** with a model that supports streaming tool calls. PEC can send the provider a network-wide [delay summary](docs/railway-data.md#why-does-the-assistant-use-local-tools-instead-of-mcp) from its latest snapshot, independent of your map filters. It includes the report time, counts and up to ten most delayed trains with service, train number, endpoints and delay. A missing train in this list could still be late. Recorded data describes the replay.

Select a train and ask **“Where is my train?”** The provider can receive that train’s reported position, observation time, service, endpoints, next stop, delay and available stop list. Select a station and ask **“Which trains stop here next?”** The provider can receive the count and up to ten matching reports. These reports do not establish arrival order. Select one line and ask **“How many trains on this line are late?”** The answer covers all regions sharing the label.

You can also ask **“Where is train 05668?”**, **“How many trains are over 30 minutes late?”** or **“Which destinations have several late trains?”** Keep leading zeroes in train numbers. A shared destination alone cannot establish an incident or a common cause.

Ask **“Where are several trains heavily delayed?”** to find stations reported as the next stop by at least two trains over 15 minutes late. This is a signal for investigation. PEC has no confirmed incident feed.

Ask **“How does PEC verify scheduled stops?”** for a cited explanation from the local railway guide. The provider can receive up to three relevant passages. PEC has no official operating manuals.

After your first request, open **AI activity** beside the assistant title to see finished chat requests, errors, cancellations, last request duration and reported tokens for this tab and configuration. Missing token reports are excluded. Reloading or switching configuration resets the counters.

A tool-assisted answer can use two model requests. The connection test checks basic text generation only.

Replies appear as the model generates them. Only completed answers enter conversation history. If the stream is interrupted, PEC removes the partial reply and restores your question for editing or retry. A question including its label can contain up to 4,000 characters. Each request includes up to eight previous question and answer pairs from this tab.

Assistant replies render Markdown as they stream, including lists, tables and code blocks. HTML appears as source text. Links and images stay inert, and your questions remain plain text.

Press **Ctrl+Shift+O** to start a new chat and focus the question box. You can also click the trash icon beside **Model settings** to clear this tab’s conversation and stop any reply in progress. Your draft, settings and map selection stay in place. **Undo** restores completed turns for five seconds. Sending another message ends that window immediately. Clearing the tab cannot recall messages already sent to the provider.

## Assistant privacy requirements

Each tab keeps its conversation in memory. Reloading, closing the tab, switching configuration sources or editing connection settings clears that conversation. An unsent draft survives settings changes. Review it before sending to a different provider.

The PEC server may process chat content only while handling the current request. It must never retain chat history or put prompts, replies, tool arguments or results into logs, traces, analytics or conversation caches. Shared railway caches may hold validated railway data independently of any conversation.

The configured model provider receives the messages and context needed to answer. Its retention policy is separate from PEC's. Only enable a provider you trust with that information.
