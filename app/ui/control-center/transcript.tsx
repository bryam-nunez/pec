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
      {!chat.turns.length && !chat.pending && <EmptyRailway />}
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

function EmptyRailway(): JSX.Element {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none grid h-full place-items-center text-muted-foreground"
    >
      <svg
        viewBox="0 0 180 100"
        className="w-40 max-w-full opacity-35"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      >
        <path
          opacity=".45"
          d="M8 34h35q6 0 11 5l24 24q5 5 11 5h83M8 48h29q6 0 11-5l20-20q5-5 11-5h26"
        />
        <path d="M8 76h37q6 0 11-5l34-34q5-5 11-5h71M89 82l31-31q5-5 11-5h41" />
        <g fill="var(--background)">
          <circle cx="23" cy="76" r="4" />
          <circle cx="105" cy="18" r="4" />
          <circle cx="70" cy="57" r="7" />
          <circle cx="103" cy="68" r="7" />
          <circle cx="144" cy="32" r="4" />
          <circle cx="156" cy="68" r="4" />
        </g>
      </svg>
    </div>
  );
}
