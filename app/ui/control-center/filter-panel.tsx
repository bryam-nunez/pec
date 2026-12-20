import { type JSX, useState, useRef, useEffect } from "react";
import type { Station } from "@/app/interfaces/stations";
import {
  bands,
  normalize,
  ranked,
  options,
  reportedStations,
  toggle,
  type Filter,
  type Trains,
} from "./network";
import { type PanelState, layers } from "./use-filters";

export type ChoicesProps = Pick<PanelState, "filters" | "apply" | "status"> & {
  stations: Station[];
  trains: Trains;
};
type Props = PanelState & ChoicesProps;
type Field = Exclude<Filter["field"], "Status">;
const sections = ["Service", "Line", "Delay", "Map visibility"] as const;
type Section = (typeof sections)[number];

function candidates(field: Field, props: ChoicesProps): Filter[] {
  if (field !== "Station") return options(props.trains, field).map((value) => ({ field, value }));
  const stations = props.stations.length ? props.stations : reportedStations(props.trains);
  return stations.map(({ code, name }) => ({ field, value: code, label: name }));
}

function Choice({
  item,
  onChange,
  checked,
}: {
  item: Filter;
  onChange: () => void;
  checked: boolean;
}): JSX.Element {
  return (
    <label className="flex cursor-pointer items-center gap-2 rounded-md p-2 hover:bg-muted">
      <input type="checkbox" checked={checked} onChange={onChange} />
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
type SearchProps = {
  label: string;
  selection?: Filter[];
  query: string | undefined;
  remove: (item: Filter) => void;
  search: (value: string) => void;
};
function FieldSearch({ label, selection, query, search, remove }: SearchProps): JSX.Element {
  const names =
    selection
      ?.toReversed()
      .map((item) => item.label ?? item.value)
      .join(", ") ?? "";
  const latest = selection?.at(-1);
  const collapsed = Boolean(names && query === undefined);
  function selectNames(input: HTMLInputElement): void {
    if (collapsed) input.select();
  }
  return (
    <label className="block">
      {selection && <span className="text-xs font-semibold text-muted-foreground">{label}</span>}
      <input
        type={collapsed ? "text" : "search"}
        aria-label={label}
        title={names || undefined}
        placeholder={selection ? "Find a station…" : "Search " + label.toLowerCase() + "…"}
        className="my-1 w-full truncate rounded-lg border bg-muted px-3 py-2 focus:outline-teal-700"
        value={query ?? names}
        onFocus={(e) => selectNames(e.currentTarget)}
        onClick={(e) => selectNames(e.currentTarget)}
        onKeyDown={(e) => {
          if (
            latest &&
            collapsed &&
            ["Backspace", "Delete"].includes(e.key) &&
            !e.nativeEvent.isComposing
          ) {
            e.preventDefault();
            if (!e.repeat) remove(latest);
          }
        }}
        onChange={(e) => {
          if (collapsed && latest && !e.target.value) remove(latest);
          else search(e.target.value);
        }}
      />
    </label>
  );
}

function matches(
  field: Field,
  panel: ChoicesProps,
  query: string | undefined,
  places: boolean,
): Filter[] {
  if (places && query === undefined) return [];
  const items = candidates(field, panel);
  const needle = normalize(query ?? "");
  if (!needle) return items;
  if (places) return ranked(items, needle, (item) => [item.value, item.label ?? ""]);
  return items.filter((item) => normalize(item.value).includes(needle));
}

function Choices({ field, panel }: { field: Field; panel: ChoicesProps }): JSX.Element {
  const [query, setQuery] = useState<string>();
  const label = field === "Station" ? "Stops at" : field;
  const selection = panel.filters.filter((f) => f.field === field);
  const selected = new Set(selection.map((f) => f.value));
  const places = ["Station", "Origin", "Destination"].includes(field);
  const items = matches(field, panel, query, places);
  const shown = places ? items.slice(0, 8) : items;
  function leave(event: React.FocusEvent<HTMLDivElement>): void {
    if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget))
      setQuery(undefined);
  }
  return (
    <div className="mb-2" onBlur={places ? leave : undefined}>
      {field !== "Delay" && (
        <FieldSearch
          label={label}
          selection={places ? selection : undefined}
          query={query}
          search={setQuery}
          remove={(item) => {
            panel.apply(toggle(panel.filters, item));
            setQuery("");
          }}
        />
      )}
      {(!places || query !== undefined) && (
        <div className="@min-[660px]:max-h-52 @min-[660px]:overflow-y-auto">
          {shown.map((item) => (
            <Choice
              key={item.value}
              item={item}
              checked={selected.has(item.value)}
              onChange={() => {
                panel.apply(toggle(panel.filters, item));
                if (places) setQuery(undefined);
              }}
            />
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
  return <Choices field={section} panel={panel} />;
}

export function JourneyFields({ panel }: { panel: ChoicesProps }): JSX.Element {
  return (
    <>
      <h3 className="mb-3 font-semibold">Journey</h3>
      <Choices field="Origin" panel={panel} />
      <Choices field="Destination" panel={panel} />
      <Choices field="Station" panel={panel} />
      <p className="text-xs text-muted-foreground">
        {panel.status || "Includes origins, destinations, next stops and verified timetable stops."}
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
