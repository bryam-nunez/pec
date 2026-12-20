import type { LocalList } from "@/app/interfaces/chat-map";
import { useActivity, type Activity } from "./activity";
import { readAnswer, type Actions } from "./read-answer";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { historyLimit, questionLimit, type ChatInput, type Turn } from "@/app/interfaces/chat";

type LocalTurn = Turn & { list?: LocalList };
function publicHistory(turns: LocalTurn[]): Turn[] {
  return turns.slice(-historyLimit).map(({ question, answer }) => ({ question, answer }));
}
async function requestAnswer(
  input: ChatInput,
  signal: AbortSignal,
  update: (text: string) => void,
  actions: Actions,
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
  return readAnswer(response.body, update, actions);
}

export type Chat = {
  stats: Activity;
  turns: LocalTurn[];
  pending?: string;
  partial: string;
  error: boolean;
  clear: () => void;
  undo?: () => void;
  send: (question: string, selection?: ChatInput["selection"]) => void;
};

function useChatHistory(): {
  turns: LocalTurn[];
  setTurns: (turns: LocalTurn[]) => void;
  clear: () => void;
  undo?: () => void;
  discard: () => void;
} {
  const [turns, setTurns] = useState<LocalTurn[]>([]);
  const [previous, setPrevious] = useState<LocalTurn[]>();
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

function useCurrentMap(map: Actions["map"]): Actions["map"] {
  const latestMap = useRef(map);
  useEffect(() => {
    latestMap.current = map;
  }, [map]);
  return (view, local) => latestMap.current?.(view, local);
}

function collectList(view: Actions["map"], local: { list?: LocalList }): Actions["map"] {
  return (query) =>
    view?.(query, {
      list: (value): void => {
        local.list = value;
      },
    });
}

export function useChat(
  connection: ChatInput["connection"],
  clearDraft: () => void,
  map: Actions["map"],
): Chat {
  const { stats, measure } = useActivity();
  const view = useCurrentMap(map);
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
    const input = { question, history: publicHistory(history.turns), connection, selection };
    const local: { list?: LocalList } = {};
    const ui = { map: collectList(view, local), update: setPartial };
    void measuredAnswer(input, controller.signal, measure, ui)
      .then((answer) => {
        if (controller.signal.aborted) return;
        history.setTurns([...history.turns, { question, answer, ...local }]);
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
  return { stats, turns: history.turns, pending, partial, error, send, clear, undo: history.undo };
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
        document.querySelector("dialog:modal, #monitoring-view")
      )
        return;
      event.preventDefault();
      if (!event.repeat) start();
    }
    document.addEventListener("keydown", handle);
    return (): void => document.removeEventListener("keydown", handle);
  }, [configured]);
}

function measuredAnswer(
  input: ChatInput,
  signal: AbortSignal,
  measure: ReturnType<typeof useActivity>["measure"],
  ui: { map: Actions["map"]; update: (text: string) => void },
): Promise<string> {
  return measure(
    (usage) =>
      requestAnswer(
        input,
        signal,
        (text) => {
          if (!signal.aborted) ui.update(text);
        },
        {
          usage,
          map: (view) => {
            if (!signal.aborted) return ui.map?.(view);
          },
        },
      ),
    signal,
  );
}
