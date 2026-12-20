import { Schema } from "effect";
import type { evidence } from "../../../../interfaces/trenalia";
const object = Schema.is(Schema.Record(Schema.String, Schema.Unknown));
const warning = "Trenalia estimates only. Not official ADIF warnings or railway safety guidance.";
function sample(value: unknown, depth: number): unknown {
  if (typeof value === "string") return value.slice(0, 350);
  if (depth === 0) return typeof value === "object" && value !== null ? "…" : value;
  if (Array.isArray(value))
    return value.slice(0, 5).map((item: unknown) => sample(item, depth - 1));
  if (!object(value)) return value;
  return Object.fromEntries(
    Object.entries(value)
      .slice(0, 20)
      .map(([k, v]) => [k, sample(v, depth - 1)]),
  );
}
function compact(payload: Record<string, unknown>): string {
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(payload).slice(0, 35)) {
    if (key === "__proto__" || key.length > 100) continue;
    const reduced = sample(value, 3);
    if (Array.isArray(value)) result[key + "Count"] = value.length;
    if (JSON.stringify(reduced).length < 3500) result[key] = reduced;
    else if (Array.isArray(reduced)) result[key] = reduced.slice(0, 1);
    if (JSON.stringify(result).length > 8500) {
      delete result[key];
      delete result[key + "Count"];
      break;
    }
  }
  return JSON.stringify(result);
}
export function summarize(tool: string, payload: unknown): typeof evidence.Type | undefined {
  if (!object(payload) || unavailable(payload)) return undefined;
  const { attribution, ...fields } = payload;
  if (!hasSource(attribution)) return undefined;
  if (tool === "get_collision_alerts" && !collisionReport(fields)) return undefined;
  const raw = JSON.stringify(fields);
  const partial = raw.length > 8500;
  const data = partial ? compact(fields) : raw;
  if (data === "{}") return undefined;
  const label = tool === "get_collision_alerts" ? warning : "Informational estimates only.";
  return {
    source:
      "Trenalia · " +
      tool.replaceAll("_", " ") +
      " · https://trenalia.org/api · " +
      label +
      " " +
      attribution.replace(/\s+/g, " "),
    data,
    partial,
  };
}
function unavailable(payload: Record<string, unknown>): boolean {
  return Boolean(payload.error) || payload.demo === true || payload.enabled === false;
}
function collisionReport(fields: Record<string, unknown>): boolean {
  return Array.isArray(fields.open) && Array.isArray(fields.past);
}
function hasSource(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.length <= 1500;
}
