import { useLanguage } from "../language";

import { ChatHeader } from "./chat-header";
import type { ApplyView } from "@/app/interfaces/chat-map";
import { Answer, TrainLinks, ResultList } from "./answer";
import { ModelSettings } from "./model-settings";
import { useModelSettings, type ModelState } from "./use-model-settings";
import { type JSX, useState, useRef, useEffect } from "react";
import { type Focus, focusKey, contextLabel, attachment } from "./chat-focus";
import { questionLimit, useChat, useNewChatShortcut, type Chat } from "./use-chat";
import type { FleetSnapshot } from "@/app/interfaces/fleet";

type AssistantProps = {
  focus: Focus;
  map?: ApplyView;
  fleet?: FleetSnapshot | null;
  open: boolean;
  close: () => void;
};

export function Assistant({ focus, open, close, map, fleet }: AssistantProps): JSX.Element {
  const { t } = useLanguage();
  const model = useModelSettings();
  const [draft, setDraft] = useState("");
  return (
    <>
      {open && (
        <button
          aria-label={t("Dismiss AI assistant", "Cerrar asistente de IA")}
          className="fixed inset-0 z-[9] md:hidden"
          onClick={close}
        />
      )}
      <aside
        id="passenger-panel"
        aria-label={t("AI assistant", "Asistente de IA")}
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
          fleet={fleet}
          map={map}
          focus={focus}
          model={model}
          draft={draft}
          setDraft={setDraft}
        />
      </aside>
    </>
  );
}

function SetupNotice({ model }: { model: ModelState }): JSX.Element {
  const { t } = useLanguage();
  if (model.state === "checking")
    return (
      <p role="status" className="px-4 text-sm text-muted-foreground">
        {t("Checking AI configuration…", "Comprobando la configuración de IA…")}
      </p>
    );
  return (
    <div role="status" className="mx-4 rounded-xl border bg-muted p-4 text-sm">
      <strong>
        {model.state === "unavailable"
          ? t("Couldn’t load AI settings", "No se pudo cargar la configuración de IA")
          : t("AI not configured", "IA sin configurar")}
      </strong>
      <p className="mt-1 text-muted-foreground">
        {t("Click the", "Pulsa el icono de")}{" "}
        <strong>{t("Model settings", "Ajustes del modelo")}</strong> {t("gear beside", "junto a")}{" "}
        <strong>{t("AI assistant", "Asistente de IA")}</strong>{" "}
        {t("to configure AI.", "para configurar la IA.")}
      </p>
    </div>
  );
}

type ConversationProps = {
  close: () => void;
  focus: Focus;
  map?: ApplyView;
  fleet?: FleetSnapshot | null;
  model: ModelState;
  draft: string;
  setDraft: (value: string) => void;
};
function Conversation(props: ConversationProps): JSX.Element {
  const { t } = useLanguage();
  const { close, focus, model, draft, setDraft, map } = props;
  const { custom, connection } = model.settings;
  const chat = useChat(custom ? connection : "server", () => setDraft(""), map);
  const name = custom ? connection.name : model.options?.server?.name;
  const configured = model.state === "configured";
  useNewChatShortcut(chat, configured);
  return (
    <>
      <ChatHeader chat={chat} close={close} open={model.open} />
      {chat.undo && (
        <div
          role="status"
          className="mx-3 mt-3 flex items-center justify-between rounded-xl bg-muted px-3 text-sm"
        >
          {t("Conversation cleared", "Conversación borrada")}
          <button
            type="button"
            className="py-2 pl-3 font-semibold hover:underline"
            onClick={chat.undo}
          >
            {t("Undo", "Deshacer")}
          </button>
        </div>
      )}
      {configured ? (
        <TrainLinks fleet={props.fleet} close={close} map={map}>
          <Transcript chat={chat} />
        </TrainLinks>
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
  const { t } = useLanguage();
  const log = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const panel = log.current;
    if (panel) panel.scrollTop = panel.scrollHeight;
  }, [chat.turns, chat.pending, chat.partial, chat.error]);
  return (
    <div
      ref={log}
      role="log"
      aria-label={t("Conversation", "Conversación")}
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
          {turn.list ? <ResultList list={turn.list} /> : <Answer text={turn.answer} />}
        </div>
      ))}
      {chat.pending && (
        <>
          <Question text={chat.pending} />
          {chat.partial ? (
            <Answer text={chat.partial} streaming />
          ) : (
            <p role="status" className="text-muted-foreground">
              {t("Waiting for a reply…", "Esperando respuesta…")}
            </p>
          )}
        </>
      )}
      {chat.error && (
        <p role="alert">
          {t(
            "Couldn’t get a reply. Check model settings or try again.",
            "No se recibió respuesta. Revisa los ajustes del modelo o inténtalo de nuevo.",
          )}
        </p>
      )}
    </div>
  );
}

function Question({ text }: { text: string }): JSX.Element {
  return <p className="ml-auto w-fit max-w-[90%] rounded-2xl bg-muted px-3 py-2">{text}</p>;
}

type DraftProps = Omit<ConversationProps, "model" | "close"> & { modelName?: string; chat: Chat };
function Draft({ focus, modelName, chat, draft, setDraft }: DraftProps): JSX.Element {
  const { t } = useLanguage();
  const label = contextLabel(focus, t);
  const [removed, setRemoved] = useState(false);
  const selection = removed ? undefined : label;
  const prefix = selection ? selection + "\n\n" : "";
  const disabled =
    !modelName || !!chat.pending || !draft.trim() || prefix.length + draft.length > questionLimit;
  function submit(): void {
    if (!disabled) chat.send(prefix + draft.trim(), selection ? attachment(focus) : undefined);
  }
  return (
    <div className="shrink-0 px-3 text-sm">
      <fieldset disabled={!modelName || !!chat.pending} className="min-w-0 disabled:opacity-45">
        {selection && (
          <button
            className="chip mb-2"
            aria-label={t("Remove context ", "Quitar contexto ") + selection}
            onClick={() => setRemoved(true)}
          >
            {selection} ×
          </button>
        )}
        <div className="composer flex items-end gap-2 rounded-2xl border bg-muted pl-3 pr-1 focus-within:ring-2 focus-within:ring-ring">
          <textarea
            id="question"
            aria-label={t("Question for the assistant", "Pregunta para el asistente")}
            placeholder={t("Ask a question…", "Haz una pregunta…")}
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
  const { t } = useLanguage();
  return (
    <div className="flex h-(--model-caption-height) items-center justify-between gap-2 overflow-hidden px-2 text-[11px] leading-3 text-muted-foreground">
      <span className="shrink-0">{t("AI can make mistakes.", "La IA puede equivocarse.")}</span>
      {modelName && (
        <span title={modelName} className="truncate font-medium text-foreground">
          {modelName}
        </span>
      )}
    </div>
  );
}

function SendButton({ disabled, submit }: { disabled: boolean; submit: () => void }): JSX.Element {
  const { t } = useLanguage();
  return (
    <button
      disabled={disabled}
      onClick={submit}
      type="button"
      aria-label={t("Send message", "Enviar mensaje")}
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
