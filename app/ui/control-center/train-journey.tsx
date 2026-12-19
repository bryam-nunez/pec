import { Schema } from "effect";
import { type JSX, useEffect, useState } from "react";
import type { TrainPosition } from "@/app/interfaces/fleet";
import { Itinerary } from "@/app/interfaces/itinerary";
import { formatDelay } from "./railway-map/train-preview";

const decode = Schema.decodeUnknownSync(Itinerary);
type State = Itinerary | "loading" | "unavailable";

function useItinerary(id: string): State {
  const [state, setState] = useState<State>("loading");
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    let timer: number;
    async function refresh(): Promise<void> {
      try {
        const response = await fetch("/api/trains/" + encodeURIComponent(id), { signal });
        if (!response.ok) throw new Error("Itinerary unavailable");
        const itinerary = decode(await response.json());
        if (!signal.aborted) setState(itinerary);
      } catch {
        if (!signal.aborted) setState("unavailable");
      }
      if (!signal.aborted) timer = window.setTimeout(() => void refresh(), 60_000);
    }
    void refresh();
    return (): void => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [id]);
  return state;
}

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
      <p className="mb-3 text-amber-800" role="status">
        Refresh failed · Stops were {Math.floor(itinerary.ageMs / 1000)} seconds old when loaded.
      </p>
    );
  }
  return null;
}

export function JourneyStops({
  train,
  state,
}: {
  train: TrainPosition;
  state: State;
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
      {!matchesJourney(train, state.detail) && (
        <p className="mb-3 text-amber-800">These stops may cover only part of the journey.</p>
      )}
      <ol
        aria-label={scheduled ? "Scheduled stops" : "Reported stops"}
        className="ml-1 border-l border-muted-foreground/40"
      >
        {state.detail.stops.map((stop, index) => (
          <li key={stop.stationCode + "-" + index} className="relative py-2 pl-4">
            <span
              aria-hidden="true"
              className="absolute top-3.5 -left-[5px] size-2.5 rounded-full border-2 border-[#006e75] bg-background"
            />
            {stop.stationName || stop.stationCode}
          </li>
        ))}
      </ol>
    </>
  );
}

export function TrainJourney({ train }: { train: TrainPosition }): JSX.Element {
  const state = useItinerary(train.id);
  return (
    <div className="min-h-0 overflow-y-auto overscroll-contain px-5 py-4 text-sm">
      <p className="font-semibold">
        {train.originName || train.originCode || "Origin unknown"} →{" "}
        {train.destinationName || train.destinationCode || "Destination unknown"}
      </p>
      <p className="mt-1 text-muted-foreground">
        Next stop · {train.nextStationName || train.nextStationCode || "Unknown"}
      </p>
      <p className="mt-1">Delay · {formatDelay(train.delayMinutes)}</p>
      <h3 className="mt-5 mb-2 border-t pt-4 font-semibold">Stops</h3>
      <JourneyStops train={train} state={state} />
    </div>
  );
}
