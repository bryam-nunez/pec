import { readAnswer } from "./read-answer";
import { useEffect, useRef, useState } from "react";
import { historyLimit, questionLimit, type ChatInput, type Turn } from "@/app/interfaces/chat";

async function requestAnswer(
  input: ChatInput,
  signal: AbortSignal,
  update: (text: string) => void,
): Promise<string> {
  const response = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-PEC-Action": "chat" },
    body: JSON.stringify(input),
    cache: "no-store",
    redirect: "error",
    signal,
  });
  if (!response.ok || !response.body) throw new Error("Chat unavailable");
  return readAnswer(response.body, update);
}

export type Chat = {
  turns: Turn[];
  pending?: string;
  partial: string;
  error: boolean;
  send: (question: string) => void;
};

export function useChat(connection: ChatInput["connection"], clearDraft: () => void): Chat {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [pending, setPending] = useState<string>();
  const [partial, setPartial] = useState("");
  const [error, setError] = useState(false);
  const active = useRef<AbortController | null>(null);
  useEffect(() => (): void => active.current?.abort(), []);
  function send(question: string): void {
    if (active.current || !question.trim() || question.length > questionLimit) return;
    const controller = new AbortController();
    active.current = controller;
    setError(false);
    setPending(question);
    setPartial("");
    const history = turns.slice(-historyLimit);
    void requestAnswer({ question, history, connection }, controller.signal, setPartial)
      .then((answer) => {
        if (controller.signal.aborted) return;
        setTurns([...turns, { question, answer }]);
        clearDraft();
      })
      .catch(() => setError(true))
      .finally(() => {
        active.current = null;
        setPending(undefined);
      });
  }
  return { turns, pending, partial, error, send };
}
