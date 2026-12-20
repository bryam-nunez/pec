import { type JSX, useEffect, useRef, useState } from "react";
import {
  type Filter,
  type Result,
  type Trains,
  dimensions,
  options,
  filtered,
  toggle,
  search,
  reportedStations,
} from "./network";
import { TrainHeading, TrainSummary, trainLabel } from "./train-label";
import type { Station } from "@/app/interfaces/stations";

type Props = {
  filters: Filter[];
  apply: (items: Filter[]) => void;
  stations: Station[];
  trains: Trains;
  choose: (result: Result) => void;
};
function FilterMenu({
  filters,
  trains,
  apply,
}: Pick<Props, "filters" | "trains" | "apply">): JSX.Element {
  const [draft, setDraft] = useState(filters);
  const count = filtered(trains, draft).length;
  return (
    <div className="menu">
      {dimensions.map((field) => (
        <details key={field} className="border-b p-2">
          <summary className="cursor-pointer py-1 font-medium">
            {field} · {draft.filter((f) => f.field === field).length}
          </summary>
          <div className="max-h-44 overflow-y-auto">
            {options(trains, field).map((value) => (
              <label key={value} className="flex items-center gap-2 p-2 hover:bg-muted">
                <input
                  type="checkbox"
                  checked={draft.some((f) => f.field === field && f.value === value)}
                  onChange={() => setDraft(toggle(draft, { field, value }))}
                />
                {value}
              </label>
            ))}
          </div>
        </details>
      ))}
      <div className="sticky bottom-0 flex justify-between bg-background p-2">
        <button onClick={() => setDraft([])}>Reset</button>
        <button
          className="rounded-lg bg-teal-800 px-3 py-2 text-white"
          onClick={() => apply(draft)}
        >
          Show {count} trains
        </button>
      </div>
    </div>
  );
}

function Match({ item }: { item: Result }): JSX.Element {
  if ("station" in item)
    return (
      <>
        {item.station.name} · {item.station.code}
      </>
    );
  if ("filter" in item) return <>{item.filter.value}</>;
  const label = trainLabel(item.train);
  return (
    <>
      <TrainHeading label={label} />
      <TrainSummary label={label} />
    </>
  );
}

function Matches({
  items,
  index,
  choose,
}: {
  items: Result[];
  index: number;
  choose: Props["choose"];
}): JSX.Element {
  useEffect(() => {
    document.getElementById("match-" + index)?.scrollIntoView({ block: "nearest" });
  }, [index]);
  return (
    <div className="menu" id="matches" role="listbox" aria-label="Search results">
      {!items.length && <p className="p-3">No matches found</p>}
      {items.map((item, i) => (
        <div key={i}>
          {items[i - 1]?.group !== item.group && (
            <h3 className="px-3 py-1 text-xs font-bold text-muted-foreground">{item.group}</h3>
          )}
          <button
            type="button"
            role="option"
            tabIndex={-1}
            aria-selected={index === i}
            id={"match-" + i}
            className="block w-full rounded-lg px-3 py-2 text-left hover:bg-muted aria-selected:bg-teal-50 aria-selected:text-teal-950"
            onClick={() => choose(item)}
          >
            <Match item={item} />
          </button>
        </div>
      ))}
    </div>
  );
}

function Search({
  stations,
  trains,
  choose,
}: Pick<Props, "stations" | "trains" | "choose">): JSX.Element {
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const items = search(query, stations.length ? stations : reportedStations(trains), trains);
  const active = Math.min(index, items.length - 1);
  const expanded = Boolean(query.trim());
  return (
    <div className="min-w-0 flex-1">
      <input
        id="find"
        type="search"
        role="combobox"
        aria-label="Search stations and trains"
        aria-expanded={expanded}
        aria-controls="matches"
        aria-activedescendant={expanded && active >= 0 ? "match-" + active : undefined}
        placeholder="Trains, stations…"
        className="h-full w-full px-2 outline-none"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setIndex(0);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" && items[active]) choose(items[active]);
          if (!items.length || !["ArrowDown", "ArrowUp"].includes(event.key)) return;
          event.preventDefault();
          setIndex((active + (event.key === "ArrowDown" ? 1 : -1) + items.length) % items.length);
        }}
      />
      {expanded && <Matches items={items} index={active} choose={choose} />}
    </div>
  );
}

export function Toolbar(props: Props): JSX.Element {
  const { root, menu, reset, close, toggleMenu } = useMenu();
  return (
    <div
      ref={root}
      onFocus={(e) => {
        if (menu && e.target.id === "find") toggleMenu(false);
      }}
      className="tools"
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          if (!menu && event.target === document.getElementById("filters")) return;
          event.stopPropagation();
          close();
          document.getElementById("filters")?.focus();
        }
      }}
    >
      <div className="search-bar">
        <SearchIcon />
        <Search
          {...props}
          key={reset}
          choose={(item) => {
            close();
            props.choose(item);
          }}
        />
        <kbd aria-hidden="true">/</kbd>
        <FilterButton menu={menu} toggleMenu={toggleMenu} />
      </div>
      {menu && (
        <FilterMenu
          {...props}
          apply={(filters) => {
            close();
            props.apply(filters);
          }}
        />
      )}
    </div>
  );
}

function useMenu(): {
  root: React.RefObject<HTMLDivElement | null>;
  menu: boolean;
  reset: number;
  close: () => void;
  toggleMenu: (resetSearch?: boolean) => void;
} {
  const root = useRef<HTMLDivElement>(null);
  const [menu, setMenu] = useState(false);
  const [reset, setReset] = useState(0);
  function close(): void {
    setMenu(false);
    setReset((n) => n + 1);
  }
  useEffect(() => {
    function outside(event: PointerEvent): void {
      if (event.target instanceof Node && !root.current?.contains(event.target)) close();
    }
    document.addEventListener("pointerdown", outside);
    return (): void => document.removeEventListener("pointerdown", outside);
  }, []);
  return {
    root,
    menu,
    reset,
    close,
    toggleMenu: (resetSearch = true): void => {
      if (resetSearch) setReset((n) => n + 1);
      setMenu(!menu);
    },
  };
}

const icon = {
  "aria-hidden": true,
  width: 16,
  height: 16,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
};
function SearchIcon(): JSX.Element {
  return (
    <svg className="ml-3 text-muted-foreground" {...icon}>
      <circle cx="10" cy="10" r="7" />
      <path d="m15 15 6 6" />
    </svg>
  );
}
function FilterIcon(): JSX.Element {
  return (
    <svg {...icon}>
      <path d="M3 7h3m6 0h9M3 17h9m6 0h3" />
      <circle cx="9" cy="7" r="3" />
      <circle cx="15" cy="17" r="3" />
    </svg>
  );
}

function FilterButton({
  menu,
  toggleMenu,
}: {
  menu: boolean;
  toggleMenu: () => void;
}): JSX.Element {
  return (
    <button
      id="filters"
      className="border-l px-3 font-medium"
      aria-expanded={menu}
      onClick={() => toggleMenu()}
    >
      <FilterIcon /> Filters
    </button>
  );
}
