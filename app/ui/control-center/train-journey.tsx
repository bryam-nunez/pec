import type { JSX } from "react";
import { useItinerary } from "./use-journey";
import type { TrainPosition } from "@/app/interfaces/fleet";
import type { RailPath } from "@/app/interfaces/rail-path";
import type { Itinerary } from "@/app/interfaces/itinerary";
import { TrainSummary, trainLabel } from "./train-label";

type State = Itinerary | "loading" | "unavailable";

type Detail = NonNullable<Itinerary["detail"]>;

function matchesJourney(train: TrainPosition, detail: Detail): boolean {
  const origin = train.originCode ?? detail.originCode;
  const destination = train.destinationCode ?? detail.destinationCode;
  return (
    origin === detail.originCode &&
    destination === detail.destinationCode &&
    detail.stops[0]?.stationCode === origin &&
    detail.stops.at(-1)?.stationCode === destination
  );
}

function StopSource({ itinerary }: { itinerary: Itinerary }): JSX.Element | null {
  if ("scheduledFor" in itinerary) {
    return (
      <p className="mb-3 text-muted-foreground">
        Scheduled stops · Renfe · {itinerary.scheduledFor}
      </p>
    );
  }
  if ("stale" in itinerary && itinerary.stale) {
    return (
      <p className="mb-3 font-medium text-foreground" role="status">
        Refresh failed · Stops were {Math.floor(itinerary.ageMs / 1000)} seconds old when loaded.
      </p>
    );
  }
  return null;
}

function StopCoverage({
  train,
  state,
  detail,
}: {
  train: TrainPosition;
  state: Itinerary;
  detail: Detail;
}): JSX.Element | null {
  const coverage = "scheduledFor" in state && state.coverage;
  if (!coverage)
    return matchesJourney(train, detail) ? null : (
      <p className="mb-3 font-medium text-foreground">
        These stops may cover only part of the journey.
      </p>
    );
  const boundary = coverage === "prefix" ? detail.stops[detail.stops.length - 1] : detail.stops[0];
  const name = boundary.stationName || boundary.stationCode;
  const message =
    coverage === "prefix"
      ? "Scheduled stops end at " + name + ". Later stops are unconfirmed."
      : "Scheduled stops start at " + name + ". Earlier stops are unconfirmed.";
  return (
    <p className="mb-3 font-medium text-foreground" role="status">
      {message}
    </p>
  );
}

type OpenStation = (code: string, name: string) => void;

export function JourneyStops({
  openStation,
  train,
  state,
}: {
  train: TrainPosition;
  state: State;
  openStation?: OpenStation;
}): JSX.Element {
  if (state === "loading") return <p role="status">Loading stops…</p>;
  if (state === "unavailable") return <p role="status">Stops unavailable</p>;
  if ("reason" in state) {
    return <p role="status">No verified train-only itinerary available.</p>;
  }
  if (!state.detail?.stops.length) {
    return <p role="status">Stops unavailable</p>;
  }
  const scheduled = "scheduledFor" in state;
  return (
    <>
      <StopSource itinerary={state} />
      <StopCoverage train={train} state={state} detail={state.detail} />
      <Timeline
        detail={state.detail}
        train={train}
        scheduled={scheduled}
        openStation={openStation}
      />
    </>
  );
}

function PathStatus({ path }: { path?: RailPath | null }): JSX.Element {
  if (path === undefined) return <p role="status">Loading route…</p>;
  if (!path)
    return (
      <p role="status" className="text-muted-foreground">
        Track details unavailable
      </p>
    );
  return (
    <div role="status" className="border-l-4 border-primary pl-2">
      <p className="font-medium">{path.partial ? "Partial route" : "Full route"}</p>
      <p className="text-xs text-muted-foreground">
        {path.partial ? "Track data is incomplete." : "Continuous line on the map."}
        {path.sections.length > 1 && " Dashed lines show estimated connections."}
        {path.source === "timetable" && " Scheduled path · Renfe"}
        {path.staleAgeMs !== undefined &&
          " Last known route · " + Math.floor(path.staleAgeMs / 60000) + " min old at load."}
      </p>
    </div>
  );
}

export function TrainJourney({
  openStation,
  train,
  path,
}: {
  train: TrainPosition;
  path?: RailPath | null;
  openStation?: OpenStation;
}): JSX.Element {
  const state = useItinerary(train);
  return (
    <div className="min-h-0 overflow-y-auto overscroll-contain px-5 pb-4 text-sm">
      <div className="bg-background py-4 z-1 @min-[660px]:sticky @min-[660px]:top-0">
        <TrainSummary label={trainLabel(train)} />
        <p className="mt-1 text-xs text-muted-foreground">
          From {train.originName || train.originCode || "Unknown origin"}
        </p>
      </div>
      <div>
        <PathStatus path={path} />
      </div>
      <h3 className="mt-5 mb-2 border-t pt-4 font-semibold">Stops</h3>
      <JourneyStops openStation={openStation} train={train} state={state} />
    </div>
  );
}

function Timeline({
  detail,
  train,
  scheduled,
  openStation,
}: {
  detail: Detail;
  train: TrainPosition;
  scheduled: boolean;
  openStation?: OpenStation;
}): JSX.Element {
  const codes = detail.stops.map((stop) => stop.stationCode);
  const target = train.nextStationCode ?? "";
  const next = codes.indexOf(target) === codes.lastIndexOf(target) ? codes.indexOf(target) : -1;
  return (
    <ol
      aria-label={scheduled ? "Scheduled stops" : "Reported stops"}
      className="ml-1 border-l border-muted-foreground/40"
    >
      {detail.stops.map((stop, index) => (
        <li key={stop.stationCode + "-" + index} className="relative py-2 pl-4">
          <span
            aria-hidden="true"
            className="absolute top-3.5 -left-[5px] size-2.5 rounded-full border-2 border-primary bg-background"
          />
          <button
            disabled={!openStation}
            className="text-left hover:underline"
            onClick={() => openStation?.(stop.stationCode, stop.stationName || stop.stationCode)}
          >
            {stop.stationName || stop.stationCode}
          </button>
          {next >= 0 && (
            <small
              className={
                index === next ? "ml-2 font-bold text-primary" : "ml-2 text-muted-foreground"
              }
            >
              {index === next ? "Next" : index < next ? "Earlier" : "Upcoming"}
            </small>
          )}
        </li>
      ))}
    </ol>
  );
}
