import { ModelSettings, SettingsButton } from "./model-settings";
import { useModelSettings, type ModelState } from "./use-model-settings";
import { type JSX, useState, useRef, useEffect } from "react";
import type { TrainPosition } from "@/app/interfaces/fleet";
import { useChat, useNewChatShortcut, type Chat } from "./use-chat";
import { questionLimit } from "@/app/interfaces/chat";
import type { Station } from "@/app/interfaces/stations";

type Focus = { train?: TrainPosition; station?: Station; line?: string };
type AssistantProps = {
  focus: Focus;
  open: boolean;
  close: () => void;
};

export function Assistant({ focus, open, close }: AssistantProps): JSX.Element {
  const model = useModelSettings();
  const [draft, setDraft] = useState("");
  return (
    <>
      {open && (
        <button
          aria-label="Dismiss AI assistant"
          className="fixed inset-0 z-[9] md:hidden"
          onClick={close}
        />
      )}
      <aside
        id="passenger-panel"
        aria-label="AI assistant"
        className={`assistant ${open ? "shown" : ""}`}
        onKeyDown={(event) => {
          if (event.key === "Escape" && open) {
            event.stopPropagation();
            close();
          }
        }}
      >
        <ModelSettings model={model} />
        <Conversation
          key={model.settings.revision}
          close={close}
          focus={focus}
          model={model}
          draft={draft}
          setDraft={setDraft}
        />
      </aside>
    </>
  );
}

function ClearButton({ clear }: { clear: () => void }): JSX.Element {
  return (
    <button
      type="button"
      title="Clear conversation (Ctrl+Shift+O)"
      aria-keyshortcuts="Control+Shift+O"
      aria-label="Clear conversation"
      onClick={clear}
      className="grid size-10 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
    >
      <svg
        aria-hidden="true"
        width="19"
        height="19"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M3 6h18M9 6V3h6v3M5 6l1 14a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1l1-14M10 10v7m4-7v7" />
      </svg>
    </button>
  );
}

function SetupNotice({ model }: { model: ModelState }): JSX.Element {
  if (model.state === "checking")
    return (
      <p role="status" className="px-4 text-sm text-muted-foreground">
        Checking AI configuration…
      </p>
    );
  return (
    <div role="status" className="mx-4 rounded-xl border bg-muted p-4 text-sm">
      <strong>
        {model.state === "unavailable" ? "Couldn’t load AI settings" : "AI not configured"}
      </strong>
      <p className="mt-1 text-muted-foreground">
        Click the <strong>Model settings</strong> gear beside <strong>AI assistant</strong> to
        configure AI.
      </p>
    </div>
  );
}

type ConversationProps = {
  close: () => void;
  focus: Focus;
  model: ModelState;
  draft: string;
  setDraft: (value: string) => void;
};
function Conversation({ close, focus, model, draft, setDraft }: ConversationProps): JSX.Element {
  const { custom, connection } = model.settings;
  const chat = useChat(custom ? connection : "server", () => setDraft(""));
  const name = custom ? connection.name : model.options?.server?.name;
  const configured = model.state === "configured";
  useNewChatShortcut(chat, configured);
  return (
    <>
      <div className="assistant-header flex items-center gap-1 border-b px-4 py-3">
        <h2 className="mr-auto font-semibold">AI assistant</h2>
        {(chat.turns.length > 0 || chat.pending) && <ClearButton clear={chat.clear} />}
        <SettingsButton open={model.open} />
        <button className="size-9 md:hidden" aria-label="Close AI assistant" onClick={close}>
          ✕
        </button>
      </div>
      {chat.undo && (
        <div
          role="status"
          className="mx-3 mt-3 flex items-center justify-between rounded-xl bg-muted px-3 text-sm"
        >
          Conversation cleared
          <button
            type="button"
            className="py-2 pl-3 font-semibold hover:underline"
            onClick={chat.undo}
          >
            Undo
          </button>
        </div>
      )}
      {configured ? (
        <Transcript chat={chat} />
      ) : (
        <div className="my-auto">
          <SetupNotice model={model} />
        </div>
      )}
      <Draft
        key={focusKey(focus)}
        focus={focus}
        modelName={configured ? name : undefined}
        chat={chat}
        draft={draft}
        setDraft={setDraft}
      />
    </>
  );
}

function Transcript({ chat }: { chat: Chat }): JSX.Element {
  const log = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const panel = log.current;
    if (panel) panel.scrollTop = panel.scrollHeight;
  }, [chat.turns, chat.pending, chat.partial, chat.error]);
  return (
    <div
      ref={log}
      role="log"
      aria-label="Conversation"
      onClick={(event) => {
        if (chat.pending || !window.getSelection()?.isCollapsed) return;
        const panel = event.currentTarget.closest("aside");
        panel?.querySelector<HTMLTextAreaElement>("#question")?.focus({ preventScroll: true });
      }}
      className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4 text-sm leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere]"
    >
      {chat.turns.map((turn, index) => (
        <div key={index} className="space-y-3">
          <Question text={turn.question} />
          <p>{turn.answer}</p>
        </div>
      ))}
      {chat.pending && (
        <>
          <Question text={chat.pending} />
          {chat.partial ? (
            <p>
              {chat.partial}
              <span aria-hidden="true" className="motion-safe:animate-pulse">
                ▍
              </span>
            </p>
          ) : (
            <p role="status" className="text-muted-foreground">
              Waiting for a reply…
            </p>
          )}
        </>
      )}
      {chat.error && <p role="alert">Couldn’t get a reply. Check model settings or try again.</p>}
    </div>
  );
}

function Question({ text }: { text: string }): JSX.Element {
  return <p className="ml-auto w-fit max-w-[90%] rounded-2xl bg-muted px-3 py-2">{text}</p>;
}

type DraftProps = Omit<ConversationProps, "model" | "close"> & { modelName?: string; chat: Chat };
function Draft({ focus, modelName, chat, draft, setDraft }: DraftProps): JSX.Element {
  const label = contextLabel(focus);
  const [removed, setRemoved] = useState<string>();
  const selection = label !== removed ? label : undefined;
  const prefix = selection ? selection + "\n\n" : "";
  const disabled =
    !modelName || !!chat.pending || !draft.trim() || prefix.length + draft.length > questionLimit;
  function submit(): void {
    if (!disabled) chat.send(prefix + draft.trim());
  }
  return (
    <div className="shrink-0 px-3 text-sm">
      <fieldset disabled={!modelName || !!chat.pending} className="min-w-0 disabled:opacity-45">
        {selection && (
          <button
            className="chip mb-2"
            aria-label={"Remove context " + selection}
            onClick={() => setRemoved(selection)}
          >
            {selection} ×
          </button>
        )}
        <div className="composer flex items-end gap-2 rounded-2xl border bg-muted pl-3 pr-1 focus-within:ring-2 focus-within:ring-ring">
          <textarea
            id="question"
            aria-label="Question for the assistant"
            placeholder="Ask a question…"
            rows={1}
            className="my-auto max-h-36 min-w-0 flex-1 resize-none py-1.5 text-[15px] leading-5 outline-none [field-sizing:content]"
            maxLength={questionLimit - prefix.length}
            value={chat.pending ? "" : draft}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault();
                submit();
              }
            }}
            onChange={(event) => setDraft(event.target.value)}
          />
          <SendButton disabled={disabled} submit={submit} />
        </div>
      </fieldset>
      <Caption modelName={modelName} />
    </div>
  );
}

function Caption({ modelName }: { modelName?: string }): JSX.Element {
  return (
    <div className="flex h-(--model-caption-height) items-center justify-between gap-2 overflow-hidden px-2 text-[11px] leading-3 text-muted-foreground">
      <span className="shrink-0">AI can make mistakes.</span>
      {modelName && (
        <span title={modelName} className="truncate font-medium text-foreground">
          {modelName}
        </span>
      )}
    </div>
  );
}

function focusKey(focus: Focus): string {
  return focus.train?.id ?? focus.station?.code ?? focus.line ?? "empty";
}

function contextLabel({ train, station, line }: Focus): string | undefined {
  return train ? "Train " + train.trainCode : station?.name || (line && "Line " + line);
}

function SendButton({ disabled, submit }: { disabled: boolean; submit: () => void }): JSX.Element {
  return (
    <button
      disabled={disabled}
      onClick={submit}
      type="button"
      aria-label="Send message"
      className="mb-1 grid size-[26px] shrink-0 place-items-center rounded-full bg-primary text-primary-foreground disabled:cursor-not-allowed"
    >
      <svg
        aria-hidden="true"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 20V4m-7 7 7-7 7 7" />
      </svg>
    </button>
  );
}
