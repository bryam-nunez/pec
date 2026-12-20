import type { FleetSnapshot } from "@/app/interfaces/fleet";
import { ActivityPanel } from "./activity";
import { SettingsButton } from "./model-settings";
import type { Chat } from "./use-chat";
import type { JSX } from "react";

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

export function ChatHeader({
  chat,
  fleet,
  close,
  open,
}: {
  chat: Chat;
  fleet?: FleetSnapshot | null;
  close: () => void;
  open: () => void;
}): JSX.Element {
  return (
    <div className="assistant-header flex items-center gap-1 border-b px-4 py-3">
      <h2 className="mr-auto font-semibold">AI assistant</h2>
      {(chat.turns.length > 0 || chat.pending) && <ClearButton clear={chat.clear} />}
      {chat.stats.requests > 0 && <ActivityPanel stats={chat.stats} fleet={fleet} />}
      <SettingsButton open={open} />
      <button className="size-9 md:hidden" aria-label="Close AI assistant" onClick={close}>
        ✕
      </button>
    </div>
  );
}
