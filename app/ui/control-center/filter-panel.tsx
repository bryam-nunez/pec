import { type JSX, useState, useRef, useEffect } from "react";
import type { Station } from "@/app/interfaces/stations";
import { bands, options, toggle, type Filter, type Trains } from "./network";
import { TrainStops } from "./train-stops";
import type { MapControls } from "./map-commands";
import { type PanelState, layers } from "./use-filters";

type Props = PanelState & Pick<MapControls, "choose"> & { stations: Station[]; trains: Trains };
const sections = ["Train stops", "Service", "Line", "Delay", "Map visibility"] as const;
type Section = (typeof sections)[number];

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
      {item.value}
    </label>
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
  if (section === "Train stops")
    return <TrainStops stations={panel.stations} trains={panel.trains} choose={panel.choose} />;
  if (section === "Map visibility") return <Layers panel={panel} />;
  const selected = new Set(panel.filters.filter((f) => f.field === section).map((f) => f.value));
  const values = options(panel.trains, section);
  return (
    <div className="max-h-52 overflow-y-auto">
      {values.map((value) => {
        const item = { field: section, value };
        return (
          <Choice
            key={value}
            item={item}
            checked={selected.has(value)}
            onChange={() => panel.apply(toggle(panel.filters, item))}
          />
        );
      })}
      {!values.length && <p className="p-2 text-muted-foreground">No matches</p>}
    </div>
  );
}

function Sections({ panel }: { panel: Props }): JSX.Element {
  const [section, setSection] = useState<Section>();
  const expanded = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (section === "Train stops") expanded.current?.querySelector("input")?.focus();
    expanded.current?.scrollIntoView({ block: "nearest" });
  }, [section]);

  return (
    <div className="overflow-y-auto overscroll-contain">
      {sections.map((name) => (
        <div ref={section === name ? expanded : null} key={name} className="border-b last:border-0">
          <button
            className="flex w-full items-center justify-between px-4 py-3 font-medium hover:bg-muted aria-expanded:font-semibold aria-expanded:bg-muted"
            id={name === "Train stops" ? "train-stops" : undefined}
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
      className="absolute top-2 left-15 z-3 flex max-h-[calc(100%-5rem)] w-[min(20rem,calc(100%-4.25rem))] @min-[660px]:top-3 @min-[660px]:left-17 min-h-0 flex-col overflow-hidden rounded-xl border bg-background text-sm shadow-lg accent-primary"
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
          className="rounded-lg bg-primary px-5 py-2 font-semibold text-primary-foreground"
          onClick={done}
        >
          Done
        </button>
      </div>
    </aside>
  );
}
