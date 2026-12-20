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
      className="chip"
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
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto pb-4">
          <div className="my-auto shrink-0">{!configured && <SetupNotice model={model} />}</div>
          <fieldset disabled={!configured} className="min-w-0 shrink-0 disabled:opacity-45">
            <Draft focus={focus} configured={configured} />
          </fieldset>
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

function Draft({ focus, configured }: { focus: Focus; configured: boolean }): JSX.Element {
  const [draft, setDraft] = useState("");
  const { train, station, line } = focus;
  const label = contextLabel(focus);
  return (
    <div className="p-4 text-sm">
      <div className="grid gap-2 rounded-xl border p-3 focus-within:ring-2 focus-within:ring-teal-700">
        <Context key={train?.id ?? station?.code ?? line ?? "empty"} label={label} />
        <textarea
          id="question"
          aria-label="Question for the assistant"
          placeholder="Ask a question…"
          rows={2}
          className="max-h-36 w-full resize-none outline-none [field-sizing:content]"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
        />
        <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
          {configured && "Sending is unavailable in preview."}
          <button disabled className="ml-auto rounded-lg bg-muted px-3 py-2">
            Send ↑
          </button>
        </div>
      </div>
    </div>
  );
}

function contextLabel({ train, station, line }: Focus): string | undefined {
  return train ? "Train " + train.trainCode : station?.name || (line && "Line " + line);
}
