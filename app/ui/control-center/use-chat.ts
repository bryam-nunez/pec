import { useLanguage } from "../language";
import type { LocalList } from "@/app/interfaces/chat-map";
import { readAnswer, type Actions } from "./read-answer";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { historyLimit, questionLimit, type ChatInput, type Turn } from "@/app/interfaces/chat";

export { questionLimit };
type LocalTurn = Turn & { list?: LocalList; selection?: ChatInput["selection"] };
type Question = { before: LocalTurn[]; question: string; selection?: ChatInput["selection"] };

export function prepareQuestion(
  turns: LocalTurn[],
  question: string,
  selection?: ChatInput["selection"],
  index?: number,
): Question {
  if (index === undefined) return { before: turns, question, selection };
  return { before: turns.slice(0, index), question, selection: turns[index]?.selection };
}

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
  return readAnswer(response.body, update, { ...actions, language: input.language });
}

export type Chat = {
  turns: LocalTurn[];
  pending?: string;
  partial: string;
  clear: () => void;
  undo?: () => void;
  send: (question: string, selection?: ChatInput["selection"], index?: number) => void;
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

function usePending(history: ReturnType<typeof useChatHistory>): {
  pending?: Question;
  partial: string;
  active: React.RefObject<AbortController | null>;
  setPending: (next?: Question) => void;
  setPartial: (text: string) => void;
  clear: () => void;
} {
  const [pending, setPending] = useState<Question>();
  const [partial, setPartial] = useState("");
  const active = useRef<AbortController | null>(null);
  useEffect(() => (): void => active.current?.abort(), []);
  function clear(): void {
    active.current?.abort();
    active.current = null;
    setPending(undefined);
    setPartial("");
    history.clear();
  }
  return { pending, partial, active, setPending, setPartial, clear };
}

export function useChat(
  connection: ChatInput["connection"],
  clearDraft: () => void,
  map: Actions["map"],
  reportReply: (success: boolean) => void,
): Chat {
  const { language } = useLanguage();
  const view = useCurrentMap(map);
  const history = useChatHistory();
  const { pending, partial, active, setPending, setPartial, clear } = usePending(history);
  function send(question: string, selection?: ChatInput["selection"], index?: number): void {
    if (active.current || !question.trim() || question.length > questionLimit) return;
    history.discard();
    const controller = new AbortController();
    active.current = controller;
    const next = prepareQuestion(history.turns, question, selection, index);
    setPending(next);
    setPartial("");
    const { before, selection: original } = next;
    const historyInput = publicHistory(before);
    const input = { language, question, history: historyInput, connection, selection: original };
    const local: { list?: LocalList } = {};
    const ui = { map: collectList(view, local), update: setPartial };
    void streamReply(input, controller.signal, ui)
      .then((answer) => {
        if (controller.signal.aborted) return;
        history.setTurns([...before, { question, answer, selection: original, ...local }]);
        reportReply(true);
        if (index === undefined) clearDraft();
      })
      .catch(() => {
        if (!controller.signal.aborted) reportReply(false);
      })
      .finally(() => {
        if (active.current !== controller) return;
        active.current = null;
        setPending(undefined);
      });
  }
  return {
    turns: pending?.before ?? history.turns,
    pending: pending?.question,
    partial,
    send,
    clear,
    undo: history.undo,
  };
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
    if (chat.pending || chat.turns.length) chat.clear();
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

function streamReply(
  input: ChatInput,
  signal: AbortSignal,
  ui: { map: Actions["map"]; update: (text: string) => void },
): Promise<string> {
  return requestAnswer(
    input,
    signal,
    (text) => {
      if (!signal.aborted) ui.update(text);
    },
    {
      map: (view) => {
        if (!signal.aborted) return ui.map?.(view);
      },
    },
  );
}
