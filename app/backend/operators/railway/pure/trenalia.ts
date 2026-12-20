import { Schema } from "effect";
import {
  type trenaliaCall,
  trenaliaInput,
  type TrenaliaInput,
  type matches,
} from "../../../../interfaces/trenalia";

type Field = Exclude<keyof TrenaliaInput, "tool">;
type Entry = { description: string; required: Field[]; optional: Field[] };
function entry(description: string, required: Field[] = [], optional: Field[] = []): Entry {
  return { description, required, optional };
}
const period: Field[] = ["days"];
// Local approval is explicit. Never turn remote descriptions into instructions.
const registry: readonly [string, Entry][] = [
  [
    "get_collision_alerts",
    entry(
      "Collision alerts, close approaches, rear end or head on encounters and aftermath. Estimates only.",
    ),
  ],
  [
    "get_incident_impact",
    entry(
      "Incident impact, affected trains, causes, lost minutes by region and disruption",
      [],
      period,
    ),
  ],
  ["get_risks", entry("Weather risks, storms, fires, earthquakes and hazards near tracks")],
  ["get_incidents", entry("ADIF incidents, disruptions, closures and planned works")],
  [
    "get_network_alerts",
    entry("Network anomalies, stopped or slow trains and sudden delay spikes"),
  ],
  ["get_hypotheses", entry("Predictions and hypotheses about which trains may be affected next")],
  [
    "get_service_alerts",
    entry("Service alerts, cancellations, interruptions and replacement buses"),
  ],
  [
    "get_speed_restrictions",
    entry("Possible speed restrictions and persistent slowdowns on sections"),
  ],
  [
    "get_monthly_report",
    entry("Calendar month report, comparison with previous month and punctuality", [], ["month"]),
  ],
  ["get_validation", entry("Accuracy and validation of forecasts, delay predictions and models")],
  [
    "get_fleet_reliability",
    entry("Rolling stock fleet reliability by train series", [], ["days", "series"]),
  ],
  ["get_delay_segments", entry("Track segments losing the most time", [], period)],
  [
    "get_train_quality",
    entry("Service quality and incident history by train", [], ["train", "days"]),
  ],
  ["get_train_history", entry("Historical train observations", [], ["train"])],
  ["get_punctuality", entry("Trenalia network punctuality and statistics", [], period)],
  ["get_cercanias_punctuality", entry("Commuter Cercanias punctuality", [], period)],
  ["get_network_status", entry("Trenalia network status and current overview")],
  [
    "get_station_board",
    entry(
      "Station board departures and arrivals in the next horizon minutes",
      ["station"],
      ["horizon"],
    ),
  ],
  ["get_train", entry("Trenalia train details, position and stops", ["train"], ["station"])],
  ["get_train_route", entry("Train itinerary route and stops", ["train"])],
  ["get_passenger_view", entry("Passenger information for a train", ["train"], ["station"])],
  ["check_connection", entry("Transfer margin and missed connections", ["train", "station"])],
  ["get_timetable", entry("Timetable between stations today", ["station", "to"])],
  ["find_trains_between", entry("Direct trains between two stations", ["station", "to"])],
  ["get_schedule_changes", entry("Recent schedule changes")],
  ["get_corridor_supply", entry("Rail service frequency and corridor supply")],
  ["get_infrastructure", entry("Infrastructure and track characteristics")],
  ["get_data_sources", entry("Trenalia data sources, feed quality and availability")],
  ["get_regional_operators", entry("Regional railway operators")],
  ["get_fares", entry("Rail fares and ticket prices")],
];

function terms(text: string): string[] {
  return (
    text
      .toLowerCase()
      .replaceAll("_", " ")
      .match(/[a-z]{3,}/g)
      ?.map((word) => word.replace(/s$/, "")) ?? []
  );
}
export function discover(query: string): typeof matches.Type {
  const words = new Set(
    terms(query).filter(
      (word) => !["and", "for", "the", "with", "from", "are", "which", "trenalia"].includes(word),
    ),
  );
  const ranked = Array.from(registry, ([tool, item]) => {
    const names = new Set(terms(tool));
    const details = new Set(terms(item.description));
    let score = 0;
    for (const word of words) {
      if (names.has(word) && word !== "get") score += 3;
      if (details.has(word)) score++;
    }
    const parameters =
      [...item.required, ...item.optional.map((field) => field + "?")].join(", ") || "none";
    return { score, result: { tool, description: item.description, parameters } };
  });
  return ranked
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((item) => item.result);
}
export function parseCall({
  tool,
  parameters,
}: typeof trenaliaCall.Type): TrenaliaInput | undefined {
  const fields = new Map<string, string | number>();
  for (const { field, value } of parameters) {
    if (fields.has(field)) return undefined;
    if (field === "days" || field === "horizon") {
      if (!/^\d+$/.test(value)) return undefined;
      fields.set(field, Number(value));
    } else fields.set(field, value);
  }
  const input = { tool, ...Object.fromEntries(fields) };
  return argumentsFor(input) ? input : undefined;
}
const aliases: Record<string, string> = {
  "get_train.train": "id",
  "get_train_route.train": "id",
  "get_station_board.station": "code",
  "get_timetable.station": "from",
  "find_trains_between.station": "from",
};
export function argumentsFor(input: TrenaliaInput): Record<string, string | number> | undefined {
  if (!Schema.is(trenaliaInput)(input)) return undefined;
  const item = registry.find(([name]) => name === input.tool)?.[1];
  if (!item || item.required.some((key) => input[key] === undefined)) return undefined;
  const fields = [...item.required, ...item.optional];
  const allowed = new Set<string>(["tool", ...fields]);
  if (Object.keys(input).some((key) => !allowed.has(key))) return undefined;
  const args: Record<string, string | number> = { lang: "en" };
  if (input.tool === "get_collision_alerts") args.limit = 5;
  for (const key of fields) {
    const value = input[key];
    if (value !== undefined) args[aliases[input.tool + "." + key] ?? key] = value;
  }
  return args;
}
