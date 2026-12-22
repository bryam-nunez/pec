import { useEffect, useRef, type JSX } from "react";
import { useLanguage } from "../language";
import { Answer } from "./answer";
import { MessagePair } from "./message-pair";
import type { Chat } from "./use-chat";

export { TrainLinks } from "./answer";

export function Transcript({ chat }: { chat: Chat }): JSX.Element {
  const { t } = useLanguage();
  const log = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const panel = log.current;
    if (panel) panel.scrollTop = panel.scrollHeight;
  }, [chat.turns, chat.pending, chat.partial]);
  return (
    <div
      ref={log}
      role="log"
      aria-label={t("Conversation", "Conversación")}
      onClick={(event) => {
        if (chat.pending || !window.getSelection()?.isCollapsed) return;
        if (event.target instanceof Element && event.target.closest("button,textarea,a")) return;
        const panel = event.currentTarget.closest("aside");
        panel?.querySelector<HTMLTextAreaElement>("#question")?.focus({ preventScroll: true });
      }}
      className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4 text-sm leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere]"
    >
      {chat.turns.map((turn, index) => (
        <MessagePair
          key={index}
          turn={turn}
          busy={!!chat.pending}
          resend={(question) => chat.send(question, undefined, index)}
        />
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
    </div>
  );
}

function Question({ text }: { text: string }): JSX.Element {
  return <p className="ml-auto w-fit max-w-[90%] rounded-2xl bg-muted px-3 py-2">{text}</p>;
}
