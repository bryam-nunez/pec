import { useLanguage } from "../language";
import { type JSX } from "react";
import type { TrainPosition } from "@/app/interfaces/fleet";
import type { RailPath } from "@/app/interfaces/rail-path";
import { Button } from "@/app/ui/shared/button";

import { TrainHeading, trainLabel } from "./train-label";
import type { Follow } from "./use-follow";
import { TrainJourney, type ItineraryState } from "./train-journey";
import { type TrainSelection } from "./train-selection";
import { journeyKey } from "@/app/interfaces/journey";

type PanelProps = {
  follow?: Follow;
  itinerary?: ItineraryState;
  openStation?: (code: string, name: string) => void;
  path?: RailPath | null;
  train: TrainPosition;
  onSelect: (selection: TrainSelection) => void;
};

export function TrainPanel(props: PanelProps): JSX.Element {
  const { t, language } = useLanguage();
  const { onSelect, train } = props;

  return (
    <aside
      aria-labelledby="trains-heading"
      className="pointer-events-auto flex max-h-full min-w-0 flex-col overflow-hidden rounded-xl border bg-background shadow-lg"
    >
      <div className="flex min-h-14 shrink-0 items-center justify-between gap-2 border-b py-2 pr-3 pl-5">
        <h2 id="trains-heading" className="min-w-0 text-sm font-semibold">
          <TrainHeading label={trainLabel(train, language)} />
        </h2>
        {props.follow && <FollowButton {...props.follow} />}
        <Button
          variant="ghost"
          size="icon"
          aria-label={t("Close train details", "Cerrar detalles del tren")}
          onClick={() => onSelect(null)}
        >
          <span aria-hidden="true" className="text-xl font-normal">
            ×
          </span>
        </Button>
      </div>
      <TrainJourney
        state={props.itinerary}
        openStation={props.openStation}
        key={journeyKey(train)}
        train={train}
        path={props.path}
      />
    </aside>
  );
}

function FollowButton({ active, toggle }: Follow): JSX.Element {
  const { t } = useLanguage();
  const label = t("Follow train", "Seguir tren");
  return (
    <Button
      className="ml-auto shrink-0"
      variant={active ? "default" : "ghost"}
      size="icon"
      aria-label={label}
      aria-pressed={active}
      onClick={toggle}
      title={active ? t("Stop following", "Dejar de seguir") : label}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      >
        <circle cx="12" cy="12" r="7.5" />
        <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
        <circle cx="12" cy="12" r="2" fill={active ? "currentColor" : "none"} />
      </svg>
    </Button>
  );
}
