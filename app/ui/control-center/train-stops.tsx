import { useLanguage } from "../language";
import { type JSX, useEffect, useState } from "react";
import type { Station } from "@/app/interfaces/stations";
import type { MapControls } from "./map-commands";
import { matchingStops, type Trains } from "./network";

type Props = Pick<MapControls, "choose"> & { stations: Station[]; trains: Trains };

export function TrainStops({ stations, trains, choose }: Props): JSX.Element {
  const { t } = useLanguage();
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const term = query.trim();
  const items = matchingStops(term, stations, trains);
  const active = Math.min(index, items.length - 1);
  function select(station: Station): void {
    choose({ group: "Stations", station });
    document.getElementById("filters")?.focus();
  }
  function change(value: string): void {
    setQuery(value);
    setIndex(0);
  }
  function key(event: React.KeyboardEvent<HTMLInputElement>): void {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Escape" && query) {
      event.preventDefault();
      event.stopPropagation();
      change("");
      return;
    }
    if (event.key === "Enter" && items[active]) return select(items[active]);
    if (!items.length || !["ArrowDown", "ArrowUp"].includes(event.key)) return;
    event.preventDefault();
    setIndex((active + (event.key === "ArrowDown" ? 1 : -1) + items.length) % items.length);
  }
  return (
    <>
      <input
        id="find-stop"
        aria-labelledby="train-stops"
        role="combobox"
        type="search"
        autoComplete="off"
        placeholder={t("Station name or code…", "Nombre o código de estación…")}
        className="w-full rounded-lg border bg-muted p-2 text-base focus:outline-ring md:text-sm"
        aria-expanded={Boolean(term)}
        aria-controls={term ? "stop-options" : undefined}
        aria-activedescendant={active >= 0 ? "stop-" + active : undefined}
        value={query}
        onChange={(event) => change(event.target.value)}
        onKeyDown={key}
      />
      {term && <Matches items={items} active={active} select={select} />}
    </>
  );
}

type MatchesProps = { items: Station[]; active: number; select: (station: Station) => void };
function Matches({ items, active, select }: MatchesProps): JSX.Element {
  const { t } = useLanguage();
  useEffect(() => {
    document.getElementById("stop-" + active)?.scrollIntoView({ block: "nearest" });
  }, [active]);
  return (
    <>
      <div
        id="stop-options"
        role="listbox"
        aria-label={t("Matching stops", "Paradas coincidentes")}
        className="mt-1 max-h-44 overflow-y-auto"
      >
        {items.map((station, i) => (
          <button
            type="button"
            key={station.code}
            id={"stop-" + i}
            role="option"
            aria-selected={active === i}
            tabIndex={-1}
            className="flex w-full items-center justify-between gap-2 rounded-lg p-2 text-left aria-[selected=false]:hover:bg-muted aria-selected:bg-primary aria-selected:text-primary-foreground"
            onClick={() => select(station)}
          >
            {station.name}
            <small>{station.code}</small>
          </button>
        ))}
      </div>
      {!items.length && (
        <p role="status" className="py-2 text-muted-foreground">
          {t("No matching stops", "No se encontraron paradas")}
        </p>
      )}
    </>
  );
}
