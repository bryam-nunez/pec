import { Header, useTheme } from "./network-header";
import type { FleetSnapshot } from "@/app/interfaces/fleet";
import { RailwayMap } from "./railway-map/railway-map";
import { TrainPanel } from "./train-panel";
import { useRailPath } from "./use-journey";
import { useExplorer } from "./use-explorer";
import { StationPanel } from "./station-panel";
import { Summary } from "./summary";
import { Assistant } from "./assistant";
import { FilterButton, FilterPanel } from "./toolbar";
import "./workspace.css";

type ControlCenterProps = { fleet: FleetSnapshot | null; warning?: string; source?: string };

function fleetTrains(fleet: FleetSnapshot | null): FleetSnapshot["trains"] {
  return fleet?.trains ?? [];
}

export function ControlCenter(props: ControlCenterProps): React.JSX.Element {
  const { fleet, warning, source = "Preview" } = props;
  const live = warning ? null : fleet;
  const ui = useExplorer(live);
  const theme = useTheme();
  const { active, station, visible, select } = ui;
  const path = useRailPath(active);
  const trains = fleetTrains(live);
  function pick(id: string | null): void {
    const train = trains.find((t) => t.id === id);
    if (train) ui.choose({ group: "Trains", train });
    else select(null);
  }
  const data = networkCounts(ui, live);
  function close(): void {
    ui.show(false);
    if (ui.assistant) document.getElementById("open-panel")?.focus();
  }

  return (
    <div className={theme.dark ? "workspace dark" : "workspace"}>
      <Header source={source} updatedAt={live?.updatedAt} warning={warning} theme={theme} ui={ui} />
      <RailwayMap
        dark={theme.dark}
        controls={ui}
        toolbar={<MapFilters ui={ui} trains={trains} />}
        path={path}
        fleet={visible}
        selection={active?.id ?? null}
        onSelect={select}
      >
        {!ui.menu && (active || station) && (
          <Details ui={ui} path={path} pick={pick} trains={trains} />
        )}
      </RailwayMap>
      <Assistant
        map={(view) =>
          ui.apply(view === "late" ? [{ field: "Status", value: "Running late" }] : [])
        }
        focus={{ train: active, station, line: selectedLine(ui) }}
        open={ui.assistant}
        close={close}
      />
      <Summary filters={ui.filters} {...data} warning={warning} apply={ui.apply} select={pick} />
    </div>
  );
}

function MapFilters({
  ui,
  trains,
}: {
  ui: ReturnType<typeof useExplorer>;
  trains: FleetSnapshot["trains"];
}): React.JSX.Element {
  return (
    <>
      <FilterButton menu={ui.menu} toggleMenu={() => ui.setMenu(!ui.menu)} />
      {ui.menu && <FilterPanel {...ui} trains={trains} />}
    </>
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
}): React.JSX.Element | null {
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
