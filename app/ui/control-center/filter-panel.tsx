import { type JSX, useState, useRef, useEffect } from "react";
import type { Station } from "@/app/interfaces/stations";
import {
  bands,
  normalize,
  options,
  reportedStations,
  toggle,
  type Filter,
  type Trains,
} from "./network";
import { type PanelState, layers } from "./use-filters";

type Props = PanelState & { stations: Station[]; trains: Trains };
type Field = Exclude<Filter["field"], "Status">;
const sections = ["Journey", "Service", "Line", "Delay", "Map visibility"] as const;
type Section = (typeof sections)[number];

function candidates(field: Field, props: Props): Filter[] {
  if (field !== "Station") return options(props.trains, field).map((value) => ({ field, value }));
  const stations = props.stations.length ? props.stations : reportedStations(props.trains);
  return stations.map(({ code, name }) => ({ field, value: code, label: name }));
}

function Choice({
  item,
  panel,
  checked,
}: {
  item: Filter;
  panel: Props;
  checked: boolean;
}): JSX.Element {
  return (
    <label className="flex cursor-pointer items-center gap-2 rounded-md p-2 hover:bg-muted">
      <input
        type="checkbox"
        checked={checked}
        onChange={() => panel.apply(toggle(panel.filters, item))}
      />
      {item.field === "Delay" && (
        <span
          className="size-3 rounded-full"
          style={{ background: bands.find(([name]) => name === item.value)?.[1] }}
        />
      )}
      {item.label ?? item.value}
      {item.label && <small className="ml-auto text-muted-foreground">{item.value}</small>}
    </label>
  );
}
function Choices({ field, panel }: { field: Field; panel: Props }): JSX.Element {
  const [query, setQuery] = useState("");
  const label = field === "Station" ? "Stops at" : field;
  const selected = new Set(panel.filters.filter((f) => f.field === field).map((f) => f.value));
  const needle = normalize(query);
  const items = candidates(field, panel).filter(
    (item) => !needle || normalize(item.value + " " + (item.label ?? "")).includes(needle),
  );
  const places = ["Station", "Origin", "Destination"].includes(field);
  const shown = places ? items.slice(0, 8) : items;
  return (
    <div className="mb-2">
      {field !== "Delay" && (
        <label className="block">
          {places && <span className="text-xs font-semibold text-muted-foreground">{label}</span>}
          <input
            type="search"
            aria-label={label}
            placeholder={places ? "Find a station…" : "Search " + label.toLowerCase() + "…"}
            className="my-1 w-full rounded-lg border bg-muted px-3 py-2 focus:outline-teal-700"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
      )}
      {(!places || query) && (
        <div className="@min-[660px]:max-h-52 @min-[660px]:overflow-y-auto">
          {shown.map((item) => (
            <Choice key={item.value} item={item} panel={panel} checked={selected.has(item.value)} />
          ))}
          {items.length > shown.length && (
            <p className="p-2 text-xs text-muted-foreground">Keep typing to narrow the results.</p>
          )}
          {!shown.length && <p className="p-2 text-muted-foreground">No matches</p>}
        </div>
      )}
    </div>
  );
}

function Layers({ panel }: { panel: Props }): JSX.Element {
  return (
    <>
      {layers.map((name) => (
        <label
          className="flex cursor-pointer items-center justify-between rounded-md py-2 hover:bg-muted"
          key={name}
        >
          {name}
          <input
            role="switch"
            type="checkbox"
            className="size-4"
            checked={panel.visibility[name]}
            onChange={() =>
              panel.setVisibility({ ...panel.visibility, [name]: !panel.visibility[name] })
            }
          />
        </label>
      ))}
    </>
  );
}

function Content({ section, panel }: { section: Section; panel: Props }): JSX.Element {
  if (section === "Map visibility") return <Layers panel={panel} />;
  if (section !== "Journey") return <Choices field={section} panel={panel} />;
  return (
    <>
      <Choices field="Origin" panel={panel} />
      <Choices field="Destination" panel={panel} />
      <Choices field="Station" panel={panel} />
      <p className="text-xs text-muted-foreground">
        Includes origins, destinations, next stops and verified timetable stops.
      </p>
    </>
  );
}

function Sections({ panel }: { panel: Props }): JSX.Element {
  const [section, setSection] = useState<Section>();
  const expanded = useRef<HTMLDivElement>(null);
  useEffect(() => {
    expanded.current?.scrollIntoView({ block: "nearest" });
  }, [section]);

  return (
    <div className="overflow-y-auto overscroll-contain">
      {sections.map((name) => (
        <div ref={section === name ? expanded : null} key={name} className="border-b last:border-0">
          <button
            className="flex w-full items-center justify-between px-4 py-3 font-medium hover:bg-muted aria-expanded:text-teal-700"
            aria-expanded={section === name}
            onClick={() => setSection(section === name ? undefined : name)}
          >
            {name}
            <svg
              aria-hidden="true"
              width="16"
              height="16"
              viewBox="0 0 16 16"
              className={section === name ? "rotate-180" : ""}
            >
              <path d="m3 6 5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.5" />
            </svg>
          </button>
          {section === name && (
            <div className="px-4 pb-3">
              <Content section={name} panel={panel} />
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
export function FilterPanel(panel: Props): JSX.Element {
  function done(): void {
    panel.setMenu(false);
    document.getElementById("filters")?.focus();
  }
  return (
    <aside
      id="filter-panel"
      aria-label="Filters"
      className="pointer-events-auto flex min-h-0 flex-col overflow-hidden rounded-xl border bg-background text-sm shadow-lg accent-teal-700"
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          done();
        }
      }}
    >
      <div className="flex shrink-0 items-center justify-between border-b px-4 py-2">
        <h2 className="text-base font-semibold">Filters</h2>
        <button
          className="size-8 rounded-md text-xl hover:bg-muted"
          aria-label="Close filters"
          onClick={done}
        >
          ×
        </button>
      </div>
      <Sections panel={panel} />
      {panel.status && (
        <p role="status" className="px-4 text-xs text-muted-foreground">
          {panel.status}
        </p>
      )}
      <div className="flex shrink-0 items-center justify-between border-t px-4 py-2">
        <button className="py-2 font-medium" onClick={panel.resetFilters}>
          Reset
        </button>
        <button
          className="rounded-lg bg-teal-800 px-5 py-2 font-semibold text-white"
          onClick={done}
        >
          Done
        </button>
      </div>
    </aside>
  );
}
