import { Option, Schema } from "effect";
import type { TrainPosition } from "@/app/interfaces/fleet";
import { MapCommands, type MapCommand } from "@/app/interfaces/map-command";
import type { Station } from "@/app/interfaces/stations";
import type { MapView } from "@/app/interfaces/chat-map";
import {
  bands,
  runningLate,
  filtered,
  reportedStations,
  type Filter,
  type Result,
  type Trains,
} from "./network";

export type MapTarget = {
  trains: Trains;
  visible: Trains;
  stations: readonly Station[];
  apply: (filters: Filter[]) => void;
  focus?: (longitude: number, latitude: number) => void;
  select: (train: TrainPosition) => void;
  open: (station: Station) => void;
  reset: () => void;
};

type Outcome = { ok: true } | { ok: false; reason: "invalid" | "unavailable"; index?: number };
export type Dispatch = (commands: readonly MapCommand[]) => Outcome;
const decode = Schema.decodeUnknownOption(MapCommands, { onExcessProperty: "error" });

function stationAction(
  target: MapTarget,
  code: string,
  focusOnly: boolean,
): (() => void) | undefined {
  const stations = target.stations.length ? target.stations : reportedStations(target.trains);
  const station = stations.find((item) => item.code === code);
  if (!station) return;
  if (!focusOnly) return () => target.open(station);
  const { focus } = target;
  if (!station.point || !focus) return;
  const [longitude, latitude] = station.point;
  return () => focus(longitude, latitude);
}

// Resolve the whole batch against one snapshot before changing React or the camera.
export function executeMapCommands(target: MapTarget, input: unknown): Outcome {
  const decoded = decode(input);
  if (Option.isNone(decoded)) return { ok: false, reason: "invalid" };
  return runBatch(target, decoded.value);
}

function runBatch(target: MapTarget, commands: readonly MapCommand[]): Outcome {
  const actions: (() => void)[] = [];
  let visible = target.visible;
  for (const [index, command] of commands.entries()) {
    switch (command.type) {
      case "setFilters": {
        const filters = [...command.filters];
        visible = filtered(target.trains, filters);
        actions.push(() => target.apply(filters));
        break;
      }
      case "selectTrain": {
        const train = visible.find((item) => item.id === command.id);
        if (!train) return { ok: false, reason: "unavailable", index };
        actions.push(() => target.select(train));
        break;
      }
      case "focusStation":
      case "selectStation": {
        const action = stationAction(target, command.code, command.type === "focusStation");
        if (!action) return { ok: false, reason: "unavailable", index };
        actions.push(action);
        break;
      }
      case "reset":
        visible = target.trains;
        actions.push(target.reset);
        break;
    }
  }
  for (const action of actions) action();
  return { ok: true };
}

function searchCommands(item: Result, visible: Trains): MapCommand[] {
  if ("station" in item) return [{ type: "selectStation", code: item.station.code }];
  if ("filter" in item) return [{ type: "setFilters", filters: [item.filter] }];
  const select: MapCommand = { type: "selectTrain", id: item.train.id };
  if (visible.some((train) => train.id === item.train.id)) return [select];
  return [{ type: "setFilters", filters: [] }, select];
}

const views: Record<MapView, readonly Filter[]> = {
  late: [runningLate],
  on_time: [{ field: "Delay", value: bands[0][0] }],
  all: [],
};

export type MapControls = {
  showView: (view: MapView) => void;
  dispatch: Dispatch;
  choose: (item: Result) => void;
  apply: MapTarget["apply"];
  reset: MapTarget["reset"];
};

export function mapControls(target: MapTarget): MapControls {
  const dispatch: Dispatch = (commands) => executeMapCommands(target, commands);
  return {
    dispatch,
    showView: (view): void => {
      dispatch([{ type: "setFilters", filters: views[view] }]);
    },
    apply: (filters): void => {
      dispatch([{ type: "setFilters", filters }]);
    },
    choose: (item): void => {
      dispatch(searchCommands(item, target.visible));
    },
    reset: (): void => {
      dispatch([{ type: "reset" }]);
    },
  };
}
