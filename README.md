# PEC

PEC is a self-hosted railway map for exploring live trains, stations and delays across Spain.

## Deployment model

**One installation serves one person.** Whether you run PEC locally, in a container or in the cloud, keep access private. PEC has no user accounts or isolation between users. Anyone with access to the installation should be treated as its owner.

PEC requires no database. The server keeps the current fleet and lookup caches in memory. Restarting clears that state. Local files such as maps, timetables and saved recordings remain available as long as their storage persists.

## Assistant privacy requirements

The assistant is currently a preview. Its design requires each browser tab to keep its own conversation, map state and undo history in memory. An assistant action may affect only the tab that requested it. Reloading or closing a tab clears its conversation.

The PEC server may process chat content only while handling the current request. It must never retain chat history or put prompts, replies, tool arguments or results into logs, traces, analytics or conversation caches. Shared railway caches may hold validated railway data independently of any conversation.

The configured model provider receives the messages and context needed to answer. Its retention policy is separate from PEC's. Only enable a provider you trust with that information.
