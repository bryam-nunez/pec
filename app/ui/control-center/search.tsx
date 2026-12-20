import { type JSX, useEffect, useState } from "react";
import { type Result, search, reportedStations } from "./network";
import { TrainHeading, TrainSummary, trainLabel } from "./train-label";
import { JourneyFields, type ChoicesProps } from "./filter-panel";

export type SearchProps = ChoicesProps & {
  choose: (result: Result) => void;
  close: () => void;
};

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
  choose: SearchProps["choose"];
}): JSX.Element {
  useEffect(() => {
    document.getElementById("match-" + index)?.scrollIntoView({ block: "nearest" });
  }, [index]);
  return (
    <div className="mt-3" id="matches" role="listbox" aria-label="Search results">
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

type Navigation = {
  items: Result[];
  active: number;
  choose: SearchProps["choose"];
  setIndex: (index: number) => void;
  clear: () => void;
};

function handleKey(event: React.KeyboardEvent<HTMLInputElement>, navigation: Navigation): void {
  if (event.nativeEvent.isComposing) return;
  const { items, active, choose, setIndex, clear } = navigation;
  if (event.key === "Escape" && event.currentTarget.value) {
    event.preventDefault();
    event.stopPropagation();
    clear();
    return;
  }
  if (event.key === "Enter" && items[active]) return choose(items[active]);
  if (!items.length || !["ArrowDown", "ArrowUp"].includes(event.key)) return;
  event.preventDefault();
  setIndex((active + (event.key === "ArrowDown" ? 1 : -1) + items.length) % items.length);
}

export function Search(panel: SearchProps): JSX.Element {
  const { stations, trains } = panel;
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const items = search(query, stations.length ? stations : reportedStations(trains), trains);
  const active = Math.min(index, items.length - 1);
  const expanded = Boolean(query.trim());
  function clear(): void {
    setQuery("");
    setIndex(0);
  }
  function choose(item: Result): void {
    clear();
    document.getElementById("find")?.blur();
    panel.choose(item);
    panel.close();
  }
  return (
    <div className="px-4 pb-5 text-sm">
      <div className="search-bar sticky top-0 z-10">
        <SearchIcon />
        <input
          id="find"
          type="search"
          role="combobox"
          aria-label="Search stations and trains"
          aria-expanded={expanded}
          aria-controls={expanded ? "matches" : undefined}
          aria-activedescendant={expanded && active >= 0 ? "match-" + active : undefined}
          placeholder="Train, station or line…"
          className="h-full min-w-0 flex-1 px-2 outline-none"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setIndex(0);
          }}
          onKeyDown={(event) => handleKey(event, { items, active, choose, setIndex, clear })}
        />
        <kbd aria-hidden="true">/</kbd>
      </div>
      {expanded ? (
        <Matches items={items} index={active} choose={choose} />
      ) : (
        <section className="mt-5 border-t pt-4">
          <JourneyFields panel={panel} />
        </section>
      )}
    </div>
  );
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
