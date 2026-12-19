import { type JSX, useState } from "react";
import type { FleetSnapshot } from "@/app/interfaces/fleet";
import { RailwayMap } from "./railway-map/railway-map";
import { TrainPanel } from "./train-panel";
import { type TrainSelection } from "./train-selection";
import { useRailPath } from "./use-journey";

function fleetLabel(count: number | null): string {
  if (count === null) return "Waiting for fleet data…";
  return count === 1 ? "1 train" : `${count} trains`;
}

type ControlCenterProps = {
  fleet: FleetSnapshot | null;
  warning?: string;
  source?: string;
};

export function ControlCenter({
  fleet,
  warning,
  source = "Preview",
}: ControlCenterProps): JSX.Element {
  const label = fleetLabel(fleet?.trains.length ?? null);
  const [selection, setSelection] = useState<TrainSelection>(null);
  const active = fleet?.trains.find((train) => train.id === selection);
  const path = useRailPath(active);
  if (selection && !active) setSelection(null);
  return (
    <div className="grid min-h-dvh grid-rows-[auto_minmax(18rem,1fr)_auto_auto] bg-background text-foreground md:grid-cols-[minmax(0,1fr)_clamp(18rem,28vw,26rem)] md:grid-rows-[auto_1fr_auto]">
      <header className="flex items-center gap-3 border-b px-4 py-4 sm:px-6">
        <span className="font-bold tracking-tight">PEC</span>
        <h1 className="border-l pl-3 text-sm font-medium">Rail control center</h1>
        <span className="ml-auto rounded-full border px-2.5 py-0.5 text-xs text-muted-foreground">
          {source}
        </span>
      </header>
      <RailwayMap path={path} fleet={fleet} selection={selection} onSelect={setSelection}>
        {active && <TrainPanel path={path} train={active} onSelect={setSelection} />}
      </RailwayMap>
      <Assistant />
      <footer className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t px-4 py-3 text-xs sm:px-6">
        <span className="font-medium">Network status</span>
        <span role="status" className="flex items-center gap-2 text-muted-foreground">
          <span
            className={
              warning
                ? "size-2 rounded-full bg-amber-500"
                : "size-2 rounded-full border border-current"
            }
            aria-hidden="true"
          />
          {warning ? `${label} · ${warning}` : label}
        </span>
      </footer>
    </div>
  );
}

function Assistant(): JSX.Element {
  return (
    <aside
      aria-labelledby="assistant-heading"
      className="flex flex-col border-t md:col-start-2 md:row-[1/4] md:border-t-0 md:border-l"
    >
      <h2 id="assistant-heading" className="border-b px-5 py-4 text-sm leading-6 font-semibold">
        Assistant
      </h2>
      <p className="m-auto max-w-xs px-6 py-8 text-center text-sm text-muted-foreground">
        Chat is unavailable in this preview.
      </p>
    </aside>
  );
}
