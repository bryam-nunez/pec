import { readAnswer } from "./read-answer";
import { useEffect, useEffectEvent, useRef, useState } from "react";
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
  clear: () => void;
  undo?: () => void;
  send: (question: string, selection?: ChatInput["selection"]) => void;
};

function useChatHistory(): {
  turns: Turn[];
  setTurns: (turns: Turn[]) => void;
  clear: () => void;
  undo?: () => void;
  discard: () => void;
} {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [previous, setPrevious] = useState<Turn[]>();
  useEffect(() => {
    if (!previous) return;
    const timer = window.setTimeout(() => setPrevious(undefined), 5000);
    return (): void => window.clearTimeout(timer);
  }, [previous]);
  function clear(): void {
    setPrevious(turns.length ? turns : undefined);
    setTurns([]);
  }
  function undo(): void {
    if (previous) setTurns(previous);
    setPrevious(undefined);
  }
  return {
    turns,
    setTurns,
    clear,
    undo: previous ? undo : undefined,
    discard: () => setPrevious(undefined),
  };
}

export function useChat(connection: ChatInput["connection"], clearDraft: () => void): Chat {
  const history = useChatHistory();
  const [pending, setPending] = useState<string>();
  const [partial, setPartial] = useState("");
  const [error, setError] = useState(false);
  const active = useRef<AbortController | null>(null);
  useEffect(() => (): void => active.current?.abort(), []);
  function clear(): void {
    active.current?.abort();
    active.current = null;
    setPending(undefined);
    setPartial("");
    setError(false);
    history.clear();
  }
  function send(question: string, selection?: ChatInput["selection"]): void {
    if (active.current || !question.trim() || question.length > questionLimit) return;
    history.discard();
    const controller = new AbortController();
    active.current = controller;
    setError(false);
    setPending(question);
    setPartial("");
    const turns = history.turns.slice(-historyLimit);
    void requestAnswer(
      { question, history: turns, connection, selection },
      controller.signal,
      (text) => {
        if (!controller.signal.aborted) setPartial(text);
      },
    )
      .then((answer) => {
        if (controller.signal.aborted) return;
        history.setTurns([...history.turns, { question, answer }]);
        clearDraft();
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      })
      .finally(() => {
        if (active.current !== controller) return;
        active.current = null;
        setPending(undefined);
      });
  }
  return { turns: history.turns, pending, partial, error, send, clear, undo: history.undo };
}

function newChatKey(event: KeyboardEvent): boolean {
  return (
    event.ctrlKey &&
    event.shiftKey &&
    !event.altKey &&
    !event.metaKey &&
    event.key.toLowerCase() === "o"
  );
}

export function useNewChatShortcut(chat: Chat, configured: boolean): void {
  const start = useEffectEvent(() => {
    if (chat.pending || chat.turns.length || chat.error) chat.clear();
    const question = document.getElementById("question");
    if (!question?.getClientRects().length) document.getElementById("open-panel")?.click();
    // Wait for the drawer to open and the cancelled reply to release the input.
    requestAnimationFrame(() => question?.focus({ preventScroll: true }));
  });
  useEffect(() => {
    if (!configured) return;
    function handle(event: KeyboardEvent): void {
      if (
        !newChatKey(event) ||
        event.defaultPrevented ||
        event.isComposing ||
        document.querySelector("dialog:modal")
      )
        return;
      event.preventDefault();
      if (!event.repeat) start();
    }
    document.addEventListener("keydown", handle);
    return (): void => document.removeEventListener("keydown", handle);
  }, [configured]);
}
