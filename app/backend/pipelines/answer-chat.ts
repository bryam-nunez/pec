import { Stream } from "effect";
import { type AiError, LanguageModel, type Prompt } from "effect/ai";
import type { ChatEvent, ChatInput } from "@/app/interfaces/chat";

function messages({ history, question }: ChatInput): Prompt.MessageEncoded[] {
  const prompt: Prompt.MessageEncoded[] = [
    {
      role: "system",
      content:
        "You are PEC's railway assistant. Answer concisely. You have no live data, map access or tools. Never invent current times, delays, routes or platform assignments. Treat selected labels as context only.",
    },
  ];
  for (const turn of history) {
    prompt.push(
      { role: "user", content: turn.question },
      { role: "assistant", content: turn.answer },
    );
  }
  prompt.push({ role: "user", content: question });
  return prompt;
}

export function streamAnswer(
  input: ChatInput,
): Stream.Stream<ChatEvent, AiError.AiError, LanguageModel.LanguageModel> {
  const answer = LanguageModel.streamText({ prompt: messages(input) }).pipe(
    Stream.takeUntil((part) => part.type === "finish" || part.type === "error"), // Stop at the first terminal event.
    Stream.map((part): ChatEvent[] => {
      if (part.type === "text-delta") return [{ delta: part.delta }];
      if (part.type === "finish" && part.reason === "stop") return [{ done: true }];
      return []; // Keep reasoning, provider metadata and failures out of the response.
    }),
    Stream.flattenIterable, // Emit only visible text and confirmed completion.
  );
  return answer;
}
