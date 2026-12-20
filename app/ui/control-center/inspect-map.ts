import type { MapTarget } from "./map-commands";
import type { MapQuery } from "@/app/interfaces/chat-map";
import { options, reportedStations } from "./network";
import { layers } from "./use-filters";

function active(target: MapTarget): string {
  const filters = target.panel?.filters.map((f) => f.field + " · " + (f.label ?? f.value)) ?? [];
  const hidden = layers.filter((name) => target.panel?.visibility[name] === false);
  return [
    "**Active filters**  " + (filters.join(", ") || "None"),
    "**Hidden layers**  " + (hidden.join(", ") || "None"),
    "**Visible trains**  " + target.visible.length + " of " + target.trains.length,
  ].join("\n\n");
}

export function inspectMap({ inspect }: MapQuery, target: MapTarget): string {
  if (inspect === "Active") return active(target);
  if (inspect === "Layers")
    return layers
      .map((name) => name + " · " + (target.panel?.visibility[name] === false ? "hidden" : "shown"))
      .join("\n\n");
  const stations = target.stations.length ? target.stations : reportedStations(target.trains);
  const values =
    inspect === "Station"
      ? stations.map((s) => s.name + " (" + s.code + ")")
      : options(target.trains, inspect);
  if (!values.length) return "No " + inspect.toLowerCase() + " choices are available right now.";
  const note = values.length > 30 ? " Showing the first 30." : "";
  return (
    "**" +
    inspect +
    " choices** (" +
    values.length +
    ")." +
    note +
    "\n\n" +
    values.slice(0, 30).join(", ")
  );
}
