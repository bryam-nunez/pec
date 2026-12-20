import { useLanguage } from "../language";
import { type JSX } from "react";
import type { TrainPosition } from "@/app/interfaces/fleet";
import type { RailPath } from "@/app/interfaces/rail-path";
import { Button } from "@/app/ui/shared/button";

import { TrainHeading, trainLabel } from "./train-label";
import { TrainJourney } from "./train-journey";
import { type TrainSelection } from "./train-selection";
import { journeyKey } from "@/app/interfaces/journey";

type PanelProps = {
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
        openStation={props.openStation}
        key={journeyKey(train)}
        train={train}
        path={props.path}
      />
    </aside>
  );
}
