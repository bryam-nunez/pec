import type { JSX } from "react";
import type { FleetSnapshot } from "@/app/interfaces/fleet";
import { RailwayMap } from "./railway-map/railway-map";
import { TrainPanel } from "./train-panel";
import { useRailPath } from "./use-journey";
import { useExplorer } from "./use-explorer";
import { StationPanel } from "./station-panel";
import { Summary } from "./summary";
import { Assistant } from "./assistant";
import { Toolbar, FilterPanel } from "./toolbar";
import "./workspace.css";

type ControlCenterProps = { fleet: FleetSnapshot | null; warning?: string; source?: string };

export function ControlCenter(props: ControlCenterProps): JSX.Element {
  const { fleet, warning, source = "Preview" } = props;
  const live = warning ? null : fleet;
  const ui = useExplorer(live);
  const { active, station, visible, select } = ui;
  const path = useRailPath(active);
  const trains = live ? live.trains : [];
  function pick(id: string | null): void {
    const train = trains.find((t) => t.id === id);
    if (train) ui.choose({ group: "Trains", train });
    else select(null);
  }
  const data = networkCounts(ui, live);
  const toolbar = <Toolbar key={ui.version} {...ui} trains={trains} />;

  return (
    <div className="workspace">
      <Header source={source} open={() => ui.show(true)}>
        {toolbar}
      </Header>
      <RailwayMap
        controls={ui}
        path={path}
        fleet={visible}
        selection={active?.id ?? null}
        onSelect={select}
      >
        {ui.menu ? (
          <FilterPanel {...ui} trains={trains} />
        ) : (
          (active || station) && <Details ui={ui} path={path} pick={pick} trains={trains} />
        )}
      </RailwayMap>
      {ui.assistant && (
        <button
          aria-label="Dismiss assistant"
          className="fixed inset-0 z-[9] md:hidden"
          onClick={() => ui.show(false)}
        />
      )}
      <Assistant
        focus={{ train: active, station, line: selectedLine(ui) }}
        open={ui.assistant}
        close={() => ui.show(false)}
      />
      <Summary filters={ui.filters} {...data} warning={warning} apply={ui.apply} select={pick} />
    </div>
  );
}

function Header({
  source,
  open,
  children,
}: {
  source: string;
  open: () => void;
  children: JSX.Element;
}): JSX.Element {
  return (
    <header className="network-header">
      <span className="text-lg font-bold tracking-tight">PEC</span>
      <h1 className="sr-only">Rail control center</h1>
      {children}
      <span className="ml-auto whitespace-nowrap text-xs tabular-nums text-muted-foreground">
        {source}
      </span>
      <button
        aria-label="Open assistant"
        className="text-sm font-semibold md:hidden"
        onClick={open}
      >
        Assistant
      </button>
    </header>
  );
}
function Details({
  ui,
  path,
  pick,
  trains,
}: {
  ui: ReturnType<typeof useExplorer>;
  path: ReturnType<typeof useRailPath>;
  pick: (id: string | null) => void;
  trains: FleetSnapshot["trains"];
}): JSX.Element | null {
  const { active, station, open, stations, select } = ui;
  return active ? (
    <TrainPanel
      path={path}
      train={active}
      onSelect={select}
      openStation={(code, name) => open(stations.find((s) => s.code === code) ?? { code, name })}
    />
  ) : station ? (
    <StationPanel
      key={station.code}
      station={station}
      date={ui.date}
      clock={ui.clock}
      trains={trains}
      select={pick}
    />
  ) : null;
}

function selectedLine(ui: ReturnType<typeof useExplorer>): string | undefined {
  const lines = ui.filters.filter((f) => f.field === "Line");
  return lines.length === 1 ? lines[0].value : undefined;
}
function networkCounts(
  ui: ReturnType<typeof useExplorer>,
  live: FleetSnapshot | null,
): Pick<React.ComponentProps<typeof Summary>, "visible" | "total"> {
  return { visible: ui.visible?.trains ?? [], total: live?.trains.length };
}
