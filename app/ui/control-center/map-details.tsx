import { NoticePanel } from "./notice-panel";
import { TrainPanel } from "./train-panel";
import { StationPanel } from "./station-panel";
import type { useExplorer } from "./use-explorer";
import type { useRailPath } from "./use-journey";
import type { FleetSnapshot } from "@/app/interfaces/fleet";
export function Details({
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
  if (ui.alerts.open) return <NoticePanel alerts={ui.alerts} ask={() => ui.show(true)} />;
  return active ? (
    <TrainPanel
      key={active.id}
      follow={ui.follow}
      itinerary={ui.itinerary}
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

export function hasDetails(ui: ReturnType<typeof useExplorer>): boolean {
  return !ui.menu && !!(ui.active || ui.station || ui.alerts.open);
}
