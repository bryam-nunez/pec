import type { MapTarget } from "./map-commands";
import { mapLabel } from "./map-language";
import { bands, runningLate, normalize, options, type Filter } from "./network";
import type { MapChange, QuickView } from "@/app/interfaces/chat-map";

export const views: Record<QuickView, Filter[]> = {
  all: [],
  reset: [],
  late: [runningLate],
  on_time: [{ field: "Delay", value: bands[0][0] }],
  "1_5": [{ field: "Delay", value: bands[1][0] }],
  "6_15": [{ field: "Delay", value: bands[2][0] }],
  "16_30": [{ field: "Delay", value: bands[3][0] }],
  over_30: [{ field: "Delay", value: bands[4][0] }],
  unknown: [{ field: "Delay", value: bands[5][0] }],
};

type Choice = "Service" | "Line" | "Origin" | "Destination" | "Delay";
export function choice(
  target: MapTarget,
  field: Choice,
  value: string,
  current: Filter[],
): Filter | string {
  if (field === "Delay") {
    const delay = Object.entries(views)
      .find(([key]) => key === value)?.[1]
      .at(0);
    if (delay) return delay;
  }
  const list = new Set([
    ...options(target.trains, field),
    ...current.filter((f) => f.field === field).map((f) => f.value),
  ]);
  const key = normalize(value);
  const matches = [...list].filter((item) => normalize(item) === key);
  if (matches.length === 1) return { field, value: matches[0] };
  const nearby = [...list].filter((item) => normalize(item).includes(key)).slice(0, 5);
  if (target.language === "es")
    return (
      "No hay una coincidencia única para " +
      value +
      " en " +
      mapLabel(field, "es") +
      "." +
      (nearby.length ? " Prueba con " + nearby.join(", ") + "." : "")
    );
  return (
    "No unique " +
    field.toLowerCase() +
    " match for " +
    value +
    "." +
    (nearby.length ? " Try " + nearby.join(", ") + "." : "")
  );
}

function sameField(a: Filter, b: Filter): boolean {
  return (
    a.field === b.field ||
    [a.field, b.field].every((field) => field === "Status" || field === "Delay")
  );
}
export function combine(current: Filter[], requested: Filter[], mode: MapChange["mode"]): Filter[] {
  const keep = current.filter(
    (item) =>
      !requested.some(
        (other) =>
          sameField(item, other) &&
          (mode === "refine" ||
            other.value === item.value ||
            (mode === "add" && item.field !== other.field)),
      ),
  );
  if (mode === "remove") return keep;
  const result = mode === "replace" ? [] : keep;
  for (const item of requested) {
    if (!result.some((f) => f.field === item.field && f.value === item.value)) result.push(item);
  }
  return result;
}
