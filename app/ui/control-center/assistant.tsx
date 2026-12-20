import { ModelSettings } from "./model-settings";
import { useModelSettings, type ModelState } from "./use-model-settings";
import { type JSX, useState } from "react";
import type { TrainPosition } from "@/app/interfaces/fleet";
import type { Station } from "@/app/interfaces/stations";

type Focus = { train?: TrainPosition; station?: Station; line?: string };
function Context({ label }: { label?: string }): JSX.Element | null {
  const [removed, setRemoved] = useState(false);
  if (!label || removed) return null;
  return (
    <button
      className="chip mb-2"
      aria-label={"Remove context " + label}
      onClick={() => setRemoved(true)}
    >
      {label} ×
    </button>
  );
}
type AssistantProps = {
  focus: Focus;
  open: boolean;
  close: () => void;
};

export function Assistant({ focus, open, close }: AssistantProps): JSX.Element {
  const model = useModelSettings();
  const configured = model.state === "configured";
  const name = model.settings.custom ? model.settings.connection.name : model.options?.server?.name;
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
        <div className="assistant-header flex items-center gap-1 border-b px-4 py-3">
          <h2 className="mr-auto font-semibold">AI assistant</h2>
          <ModelSettings model={model} />
          <button className="size-9 md:hidden" aria-label="Close AI assistant" onClick={close}>
            ✕
          </button>
        </div>
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
          <div className="my-auto shrink-0">{!configured && <SetupNotice model={model} />}</div>
          <Draft focus={focus} modelName={configured ? name : undefined} />
        </div>
      </aside>
    </>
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

function Draft({ focus, modelName }: { focus: Focus; modelName?: string }): JSX.Element {
  const [draft, setDraft] = useState("");
  const { train, station, line } = focus;
  return (
    <div className="shrink-0 px-3 text-sm">
      <fieldset disabled={!modelName} className="min-w-0 disabled:opacity-45">
        <Context key={train?.id ?? station?.code ?? line ?? "empty"} label={contextLabel(focus)} />
        <div className="composer flex items-end gap-2 rounded-2xl border bg-muted pl-3 pr-1 focus-within:ring-2 focus-within:ring-ring">
          <textarea
            id="question"
            aria-label="Question for the assistant"
            placeholder="Ask a question…"
            rows={1}
            className="my-auto max-h-36 min-w-0 flex-1 resize-none py-1.5 text-[15px] leading-5 outline-none [field-sizing:content]"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
          <SendButton />
        </div>
      </fieldset>
      <div className="flex h-(--model-caption-height) items-center justify-between gap-2 overflow-hidden px-2 text-[11px] leading-3 text-muted-foreground">
        <span className="shrink-0">AI can make mistakes.</span>
        {modelName && (
          <span title={modelName} className="truncate font-medium text-foreground">
            {modelName}
          </span>
        )}
      </div>
    </div>
  );
}

function contextLabel({ train, station, line }: Focus): string | undefined {
  return train ? "Train " + train.trainCode : station?.name || (line && "Line " + line);
}

function SendButton(): JSX.Element {
  return (
    <button
      disabled
      type="button"
      aria-label="Send message"
      title="Sending is unavailable in preview"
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
