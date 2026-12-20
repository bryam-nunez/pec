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

export async function readAnswer(
  body: ReadableStream<Uint8Array>,
  update: (text: string) => void,
): Promise<string> {
  let answer = "";
  for await (const event of events(body)) {
    if ("done" in event) {
      if (!Schema.is(chatAnswer)({ answer })) throw new Error("Empty reply");
      return answer;
    }
    answer += event.delta;
    if (answer.length > answerLimit) throw new Error("Reply too long");
    update(answer);
  }
  throw new Error("Incomplete reply");
}
