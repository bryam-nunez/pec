import type { MapView, ApplyView } from "@/app/interfaces/chat-map";
import { Schema } from "effect";
import { chatEvent, chatAnswer, answerLimit, type ChatEvent } from "@/app/interfaces/chat";

async function* events(body: ReadableStream<Uint8Array>): AsyncGenerator<ChatEvent> {
  const reader = body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let pending = "";
  try {
    let part = await reader.read();
    while (!part.done) {
      const lines = (pending + decoder.decode(part.value, { stream: true })).split("\n");
      pending = lines.pop() ?? "";
      for (const line of lines) yield parseEvent(line);
      part = await reader.read();
    }
  } finally {
    await reader.cancel();
  }
}

function parseEvent(line: string): ChatEvent {
  const event: unknown = JSON.parse(line);
  if (!Schema.is(chatEvent)(event)) throw new Error("Invalid reply");
  return event;
}

export type Actions = { language?: "en" | "es"; map?: ApplyView; usage?: (count: number) => void };

export async function readAnswer(
  body: ReadableStream<Uint8Array>,
  update: (text: string) => void,
  actions: Actions = {},
): Promise<string> {
  let answer = "";
  let map: MapView | undefined;
  const sources = new Set<string>();
  for await (const event of events(body)) {
    if ("map" in event) {
      map = event.map;
      continue;
    }
    if ("tokens" in event) {
      actions.usage?.(event.tokens);
      continue;
    }
    if ("sources" in event) {
      event.sources.forEach((name) => sources.add(name));
      continue;
    }
    if ("done" in event) {
      return complete(answer, sources, map, actions);
    }
    answer += event.delta;
    if (answer.length > answerLimit) throw new Error("Reply too long");
    if (!map) update(answer);
  }
  throw new Error("Incomplete reply");
}

function complete(
  answer: string,
  sources: Set<string>,
  map: MapView | undefined,
  actions: Actions,
): string {
  const local = typeof map === "object" && "radiusKm" in map;
  const valid = Schema.is(chatAnswer)({ answer });
  if (!valid && !local) throw new Error("Empty reply");
  const result = map && actions.map?.(map);
  if (result) return result.slice(0, answerLimit);
  if (!valid) throw new Error("Missing local result");
  return cite(answer, sources, actions.language);
}

function cite(answer: string, sources: Set<string>, language: Actions["language"]): string {
  const heading = language === "es" ? "Referencias" : "References";
  const cited = sources.size
    ? answer + "\n\n**" + heading + "**\n" + Array.from(sources, (name) => "- " + name).join("\n")
    : answer;
  return cited.length <= answerLimit ? cited : answer;
}
