import { useLanguage } from "../language";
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
  const { t } = useLanguage();
  if ("scheduledFor" in itinerary) {
    return (
      <p className="mb-3 text-muted-foreground">
        {t("Scheduled stops · Renfe ·", "Paradas previstas · Renfe ·")} {itinerary.scheduledFor}
      </p>
    );
  }
  if ("stale" in itinerary && itinerary.stale) {
    return (
      <p className="mb-3 font-medium text-foreground" role="status">
        {t("Refresh failed · Stops were", "Error al actualizar · Los datos tenían")}{" "}
        {Math.floor(itinerary.ageMs / 1000)}{" "}
        {t("seconds old when loaded.", "s de antigüedad al cargarse.")}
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
  const { t } = useLanguage();
  const coverage = "scheduledFor" in state && state.coverage;
  if (!coverage)
    return matchesJourney(train, detail) ? null : (
      <p className="mb-3 font-medium text-foreground">
        {t(
          "These stops may cover only part of the journey.",
          "Estas paradas pueden cubrir solo parte del trayecto.",
        )}
      </p>
    );
  const boundary = coverage === "prefix" ? detail.stops[detail.stops.length - 1] : detail.stops[0];
  const name = boundary.stationName || boundary.stationCode;
  const message =
    coverage === "prefix"
      ? t("Scheduled stops end at ", "Las paradas previstas terminan en ") +
        name +
        t(". Later stops are unconfirmed.", ". Las siguientes paradas no están confirmadas.")
      : t("Scheduled stops start at ", "Las paradas previstas comienzan en ") +
        name +
        t(". Earlier stops are unconfirmed.", ". Las paradas anteriores no están confirmadas.");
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
  const { t } = useLanguage();
  if (state === "loading") return <p role="status">{t("Loading stops…", "Cargando paradas…")}</p>;
  if (state === "unavailable")
    return <p role="status">{t("Stops unavailable", "Paradas no disponibles")}</p>;
  if ("reason" in state) {
    return (
      <p role="status">
        {t(
          "No verified train-only itinerary available.",
          "No hay un itinerario verificado exclusivamente en tren.",
        )}
      </p>
    );
  }
  if (!state.detail?.stops.length) {
    return <p role="status">{t("Stops unavailable", "Paradas no disponibles")}</p>;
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
  const { t } = useLanguage();
  if (path === undefined) return <p role="status">{t("Loading route…", "Cargando ruta…")}</p>;
  if (!path)
    return (
      <p role="status" className="text-muted-foreground">
        {t("Track details unavailable", "Información de la vía no disponible")}
      </p>
    );
  return (
    <div role="status" className="border-l-4 border-primary pl-2">
      <p className="font-medium">
        {path.partial ? t("Partial route", "Ruta parcial") : t("Full route", "Ruta completa")}
      </p>
      <p className="text-xs text-muted-foreground">
        {path.partial
          ? t("Track data is incomplete.", "Los datos de la vía están incompletos.")
          : t("Continuous line on the map.", "Línea continua en el mapa.")}
        {path.sections.length > 1 &&
          t(
            " Dashed lines show estimated connections.",
            " Las líneas discontinuas indican enlaces estimados.",
          )}
        {path.source === "timetable" && t(" Scheduled path · Renfe", " Ruta prevista · Renfe")}
        {path.staleAgeMs !== undefined &&
          t(" Last known route · ", " Última ruta conocida · ") +
            Math.floor(path.staleAgeMs / 60000) +
            t(" min old at load.", " min de antigüedad al cargarse.")}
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
  const { t, language } = useLanguage();
  const state = useItinerary(train);
  return (
    <div className="min-h-0 overflow-y-auto overscroll-contain px-5 pb-4 text-sm">
      <div className="bg-background py-4 z-1 @min-[660px]:sticky @min-[660px]:top-0">
        <TrainSummary label={trainLabel(train, language)} />
        <p className="mt-1 text-xs text-muted-foreground">
          {t("From", "Desde")}{" "}
          {train.originName || train.originCode || t("Unknown origin", "Origen desconocido")}
        </p>
      </div>
      <div>
        <PathStatus path={path} />
      </div>
      <h3 className="mt-5 mb-2 border-t pt-4 font-semibold">{t("Stops", "Paradas")}</h3>
      <JourneyStops openStation={openStation} train={train} state={state} />
    </div>
  );
}

type TimelineProps = {
  detail: Detail;
  train: TrainPosition;
  scheduled: boolean;
  openStation?: OpenStation;
};
function Timeline(props: TimelineProps): JSX.Element {
  const { detail, train, scheduled, openStation } = props;
  const { t } = useLanguage();
  const codes = detail.stops.map((stop) => stop.stationCode);
  const target = train.nextStationCode ?? "";
  const next = codes.indexOf(target) === codes.lastIndexOf(target) ? codes.indexOf(target) : -1;
  return (
    <ol
      aria-label={
        scheduled
          ? t("Scheduled stops", "Paradas previstas")
          : t("Reported stops", "Paradas comunicadas")
      }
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
              {index === next
                ? t("Next", "Próxima")
                : index < next
                  ? t("Earlier", "Anterior")
                  : t("Upcoming", "Pendiente")}
            </small>
          )}
        </li>
      ))}
    </ol>
  );
}
