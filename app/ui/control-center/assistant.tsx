import { ModelSettings } from "./model-settings";
import { type JSX, useState } from "react";
import type { TrainPosition } from "@/app/interfaces/fleet";
import { Search, type SearchProps } from "./search";
import type { Station } from "@/app/interfaces/stations";

type Focus = { train?: TrainPosition; station?: Station; line?: string };
function prompts({ train, station, line }: Focus): string[] {
  if (train) return ["Where does this train stop next?", "Is my train running late?"];
  if (station) return ["What are the next departures?", "Which trains are arriving here?"];
  if (line) return ["Which stops are on this line?", "Are there delays on this line?"];
  return ["Which trains are running late?", "Help me find a station"];
}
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
  search: SearchProps;
  version: number;
};

type Mode = "Search" | "AI";

export function Assistant({ focus, open, search, version }: AssistantProps): JSX.Element {
  const [mode, setMode] = useState<Mode>("Search");
  function switchTo(next: Mode): void {
    setMode(next);
    requestAnimationFrame(() =>
      document.getElementById(next === "Search" ? "find" : "question")?.focus(),
    );
  }
  return (
    <>
      {open && (
        <button
          aria-label="Dismiss search and AI"
          className="fixed inset-0 z-[9] md:hidden"
          onClick={search.close}
        />
      )}
      <aside
        id="passenger-panel"
        aria-label="Search and AI"
        className={`assistant ${open ? "shown" : ""}`}
        onKeyDown={(event) => {
          if (event.key !== "Escape") return;
          event.stopPropagation();
          if (open) search.close();
          else
            event.currentTarget.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus();
        }}
      >
        <ModeSwitch mode={mode} switchTo={switchTo} close={search.close} />
        <div hidden={mode !== "Search"} className="min-h-0 overflow-y-auto overscroll-contain">
          <Search key={version} {...search} />
        </div>
        <div hidden={mode !== "AI"} className="mt-auto overflow-y-auto">
          <ModelSettings />
          <Draft focus={focus} />
        </div>
      </aside>
    </>
  );
}

function ModeSwitch({
  mode,
  switchTo,
  close,
}: {
  mode: Mode;
  switchTo: (mode: Mode) => void;
  close: () => void;
}): JSX.Element {
  return (
    <div className="flex items-center gap-2 p-4">
      <div role="group" aria-label="Panel mode" className="flex flex-1 rounded-xl bg-muted p-1">
        {(["Search", "AI"] as const).map((name) => (
          <button
            key={name}
            id={name.toLowerCase() + "-mode"}
            aria-pressed={mode === name}
            className="flex-1 rounded-lg py-2 text-sm font-semibold text-muted-foreground aria-pressed:bg-background aria-pressed:text-teal-800 aria-pressed:shadow-sm"
            onClick={() => switchTo(name)}
          >
            {name}
          </button>
        ))}
      </div>
      <button className="size-9 md:hidden" aria-label="Close search and AI" onClick={close}>
        ✕
      </button>
    </div>
  );
}

function Draft({ focus }: { focus: Focus }): JSX.Element {
  const [draft, setDraft] = useState("");
  const { train, station, line } = focus;
  const label = contextLabel(focus);
  return (
    <div className="grid gap-3 p-4 text-sm">
      <div className="flex items-center justify-between">
        <strong>Ask about your journey</strong>
        <span className="rounded-full bg-muted px-2 py-1 text-xs text-muted-foreground">
          Preview
        </span>
      </div>
      {prompts(focus).map((prompt) => (
        <button
          key={prompt}
          className="rounded-xl border p-3 text-left hover:bg-muted"
          onClick={() => {
            setDraft(prompt);
            document.getElementById("question")?.focus();
          }}
        >
          {prompt}
        </button>
      ))}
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
          Sending is unavailable in preview.
          <button disabled className="rounded-lg bg-muted px-3 py-2">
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
