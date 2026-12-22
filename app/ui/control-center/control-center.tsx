import { Details, hasDetails } from "./map-details";
import { Header, useTheme, LanguageProvider, useLanguage } from "./network-header";
import type { FleetSnapshot } from "@/app/interfaces/fleet";
import { RailwayMap } from "./railway-map/railway-map";
import { useRailPath } from "./use-journey";
import { useExplorer } from "./use-explorer";
import { Summary } from "./summary";
import { Assistant } from "./assistant";
import { FilterButton, FilterPanel } from "./toolbar";
import { OverviewPanel } from "../monitoring/overview";
import "./workspace.css";

type ControlCenterProps = { fleet: FleetSnapshot | null; warning?: string; source?: string };

export function ControlCenter(props: ControlCenterProps): React.JSX.Element {
  return (
    <LanguageProvider>
      <Workspace {...props} />
    </LanguageProvider>
  );
}
function Workspace(props: ControlCenterProps): React.JSX.Element {
  const { fleet, warning, source = "Preview" } = props;
  const live = warning ? null : fleet;
  const ui = useExplorer(live, source === "Live feed");
  const theme = useTheme();
  const { active, station, visible, select } = ui;
  const path = useRailPath(active);
  const trains = live?.trains ?? [];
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
    <div className={theme.dark ? "workspace dark" : "workspace"} data-collapsed={ui.collapsed}>
      <Header source={source} updatedAt={live?.updatedAt} warning={warning} theme={theme} ui={ui} />
      <div className="contents" inert={ui.monitoring} aria-hidden={ui.monitoring}>
        <RailwayMap
          dark={theme.dark}
          controls={ui}
          toolbar={<MapFilters ui={ui} trains={trains} />}
          path={path}
          fleet={visible}
          selection={active?.id ?? null}
          onSelect={select}
        >
          {hasDetails(ui) && <Details ui={ui} path={path} pick={pick} trains={trains} />}
        </RailwayMap>
        <Assistant
          fleet={live}
          map={ui.showView}
          focus={{ notice: ui.alerts.attachment, train: active, station, line: selectedLine(ui) }}
          open={ui.assistant}
          close={close}
        />
        <Summary {...data} warning={warning} apply={ui.apply} select={pick} />
      </div>
      <MonitoringView active={ui.monitoring} />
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
      <FilterButton
        menu={ui.menu}
        toggleMenu={() => {
          ui.alerts.close();
          ui.setMenu(!ui.menu);
        }}
      />
      {ui.menu && <FilterPanel {...ui} trains={trains} />}
    </>
  );
}
function selectedLine(ui: ReturnType<typeof useExplorer>): string | undefined {
  const lines = ui.filters.filter((f) => f.field === "Line");
  return lines.length === 1 ? lines[0].value : undefined;
}
function networkCounts(
  ui: ReturnType<typeof useExplorer>,
  live: FleetSnapshot | null,
): Pick<React.ComponentProps<typeof Summary>, "visible" | "total" | "alerts" | "filters"> {
  return {
    filters: ui.filters,
    alerts: { data: ui.alerts.data, open: ui.alerts.open, toggle: ui.toggleAlerts },
    visible: ui.visible?.trains ?? [],
    total: live?.trains.length,
  };
}

function MonitoringView({ active }: { active: boolean }): React.JSX.Element | null {
  const { t } = useLanguage();
  if (!active) return null;
  return (
    <main
      id="monitoring-view"
      aria-label={t("Application monitoring", "Monitorización de la aplicación")}
      tabIndex={0}
    >
      <OverviewPanel />
    </main>
  );
}
