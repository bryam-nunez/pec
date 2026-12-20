import { useLanguage } from "../language";
import { type JSX, useState, useEffect } from "react";
import { liveService, type Call, type StationMap, type Station } from "@/app/interfaces/stations";
import type { Trains } from "./network";
import { formatDelay } from "./railway-map/train-preview";

function isStationMap(value: unknown): value is StationMap {
  return (
    !!value &&
    typeof value === "object" &&
    "stations" in value &&
    Array.isArray(value.stations) &&
    "trips" in value &&
    !!value.trips &&
    "date" in value
  );
}
export function useLocalData(date: string): StationMap | null | undefined;
export function useLocalData(date: string, code: string): Call[] | null | undefined;
export function useLocalData(date: string, code?: string): StationMap | Call[] | null | undefined {
  const url = "/api/stations?" + new URLSearchParams(code ? { date, code } : { date, view: "map" });
  const [loaded, setLoaded] = useState<{ url: string; data: StationMap | Call[] | null }>();
  useEffect(() => {
    const controller = new AbortController();
    async function load(): Promise<void> {
      const res = await fetch(url, { signal: controller.signal });
      const data: unknown = res.ok ? await res.json() : null;
      if (controller.signal.aborted) return;
      if (code) setLoaded({ url, data: Array.isArray(data) ? data : null });
      else setLoaded({ url, data: isStationMap(data) ? data : null });
    }
    void load().catch(() => {
      if (!controller.signal.aborted) setLoaded({ url, data: null });
    });
    return (): void => controller.abort();
  }, [url, code]);
  return loaded?.url === url ? loaded.data : undefined;
}

type Board = {
  station: Station;
  date: string;
  clock: string;
  trains: Trains;
  select: (id: string | null) => void;
};
type Direction = "departure" | "arrival";

type ServiceProps = { call: Call; board: Board; mode: Direction };
function Service({ call, board, mode }: ServiceProps): JSX.Element {
  const { t, language } = useLanguage();
  const train = liveService(call, board.trains, board.date);
  const time = call[mode];
  const hour = Number(time.slice(0, 2));
  const label =
    hour < 24
      ? time
      : String(hour % 24).padStart(2, "0") + time.slice(2) + " +" + Math.floor(hour / 24) + "d";
  const destination = mode === "departure" ? call.to : call.from;
  return (
    <li className="border-b">
      <button
        disabled={!train}
        onClick={() => train && board.select(train.id)}
        className="flex w-full gap-3 py-3 text-left enabled:hover:bg-muted"
      >
        <time className="font-semibold tabular-nums">{label}</time>
        <span>
          {destination}
          <small className="block text-muted-foreground">
            {train
              ? [
                  train.line || train.productName,
                  train.trainCode,
                  t("Live", "En directo"),
                  formatDelay(train.delayMinutes, language),
                ]
                  .filter(Boolean)
                  .join(" · ")
              : t("Scheduled · ", "Horario · ") +
                (call.key.startsWith("commuter:")
                  ? t("Commuter", "Cercanías")
                  : call.key.split(":")[1])}
          </small>
        </span>
        {train && (
          <span className="ml-auto text-primary" aria-hidden="true">
            →
          </span>
        )}
      </button>
    </li>
  );
}

export function StationPanel(board: Board): JSX.Element {
  const { t, language } = useLanguage();
  const { station, date, select } = board;
  const direct = board.trains.filter((t) => t.nextStationCode === station.code);
  return (
    <aside
      aria-label={station.name}
      className="pointer-events-auto flex max-h-full flex-col overflow-hidden rounded-xl border bg-background text-sm shadow-lg"
    >
      <div className="flex items-center gap-3 border-b px-4 py-3">
        <h2 className="font-semibold">{station.name}</h2>
        <button
          className="ml-auto p-2"
          aria-label={t("Close station details", "Cerrar detalles de la estación")}
          onClick={() => select(null)}
        >
          ✕
        </button>
      </div>
      <div className="overflow-y-auto overscroll-contain px-4 pb-4">
        <p className="my-3 text-xs text-muted-foreground">
          {t("Renfe schedule", "Horario de Renfe")} · {date} · {t("Madrid time", "hora de Madrid")}
        </p>
        {direct.length > 0 && (
          <details className="mb-3">
            <summary>
              {t("Next stop here", "Próxima parada aquí")} · {direct.length}{" "}
              {t("live", "en directo")}
            </summary>
            {direct.map((t) => (
              <button
                className="block py-2 text-left font-medium hover:underline"
                key={t.id}
                onClick={() => select(t.id)}
              >
                {t.trainCode} · {t.destinationName} · {formatDelay(t.delayMinutes, language)}
              </button>
            ))}
          </details>
        )}
        <BoardRows {...board} />
      </div>
    </aside>
  );
}

function BoardRows(board: Board): JSX.Element {
  const { t } = useLanguage();
  const { date, clock, station } = board;
  const [mode, setMode] = useState<Direction>("departure");
  const [all, setAll] = useState(false);
  const calls = useLocalData(date, station.code);
  const rows = calls
    ?.filter((c) => c[mode] && (all || c[mode] >= clock))
    .sort((a, b) => a[mode].localeCompare(b[mode]));
  return (
    <>
      <div className="flex gap-3 border-b">
        {(["departure", "arrival"] as const).map((d) => (
          <button
            key={d}
            aria-pressed={mode === d}
            className="py-2 capitalize aria-pressed:border-b-2 aria-pressed:border-primary"
            onClick={() => setMode(d)}
          >
            {d === "departure" ? t("departures", "Salidas") : t("arrivals", "Llegadas")}
          </button>
        ))}
      </div>
      {rows ? (
        <>
          <button className="py-2 text-xs underline" onClick={() => setAll(!all)}>
            {all
              ? t("From ", "Desde las ") + clock
              : t("Show whole service day", "Ver todo el día")}
          </button>
          {!rows.length && <EmptyBoard mode={mode} />}
          <ol>
            {rows.map((call, i) => (
              <Service key={i} board={board} mode={mode} call={call} />
            ))}
          </ol>
        </>
      ) : (
        <p role="status">
          {calls === null
            ? t("Station schedule unavailable", "Horario de la estación no disponible")
            : t("Loading schedule…", "Cargando horario…")}
        </p>
      )}
    </>
  );
}

function EmptyBoard({ mode }: { mode: Direction }): JSX.Element {
  const { t } = useLanguage();
  return (
    <p>
      {t(
        `No ${mode}s scheduled in this window.`,
        mode === "departure"
          ? "No hay salidas previstas en este intervalo."
          : "No hay llegadas previstas en este intervalo.",
      )}
    </p>
  );
}
