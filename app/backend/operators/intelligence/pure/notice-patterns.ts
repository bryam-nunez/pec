import { Schema } from "effect";
import type { NoticeReport } from "../../../../interfaces/notices";
import type { Station } from "../../../../interfaces/stations";

const group = Schema.Struct({
  label: Schema.String,
  count: Schema.Int,
  examples: Schema.Array(Schema.String),
});
export const patternReport = Schema.Union([
  Schema.Struct({ status: Schema.Literals(["unavailable", "outdated", "recording"]) }),
  Schema.Struct({
    status: Schema.Literal("published"),
    source: Schema.String,
    asOf: Schema.String,
    total: Schema.Int,
    unclassified: Schema.Int,
    topics: Schema.Array(group),
    repeatedStations: Schema.Array(group),
  }),
]);
const topics = [
  { label: "Lifts / elevators", pattern: /\b(ascens\w*|asc|igogail\w*|elevador\w*)\b/ },
  {
    label: "Escalators",
    pattern: /\b(escaleras? mecanicas?|escales mecaniques|eskailera mekaniko\w*)\b/,
  },
  {
    label: "Works / maintenance",
    pattern: /\b(obras?|obres|mantenimiento|manteniment|lanak|lanengatik)\b/,
  },
  {
    label: "Alternative transport",
    pattern: /\b(autobus\w*|carretera|transporte alternativo|transport alternatiu|ordezko)\b/,
  },
  {
    label: "Service interruptions",
    pattern: /sin servicio ferroviario|interrumpid\w*|no circula\w*|suspendid\w*|interrompu\w*/,
  },
  { label: "Delays", pattern: /\b(retrasos?|demoras?|retards?|atzerapen\w*)\b/ },
];
type Groups = Map<string, typeof group.Type>;
function add(groups: Groups, key: string, label: string, id: string): void {
  const previous = groups.get(key);
  groups.set(key, {
    label,
    count: (previous?.count ?? 0) + 1,
    examples: [...(previous?.examples ?? []), id].slice(0, 3),
  });
}
function sorted(groups: Groups): Array<typeof group.Type> {
  return [...groups.values()].sort((a, b) => b.count - a.count);
}
export function noticePatterns(
  report: NoticeReport,
  stations: readonly Station[],
): typeof patternReport.Type {
  if (report.status !== "published") return report;
  const names = new Map(stations.map((s) => [s.code, s.name]));
  const counts: Groups = new Map(),
    locations: Groups = new Map();
  let unclassified = 0;
  for (const { message, id, stops } of report.notices) {
    const text = message.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
    const hits = topics.filter((topic) => topic.pattern.test(text));
    if (!hits.length) unclassified++;
    for (const { label } of hits) add(counts, label, label, id);
    for (const code of new Set(stops)) add(locations, code, names.get(code) ?? code, id);
  }
  return {
    status: "published",
    source: report.source,
    asOf: report.asOf,
    total: report.notices.length,
    unclassified,
    topics: sorted(counts),
    repeatedStations: sorted(locations)
      .filter((g) => g.count > 1)
      .slice(0, 8),
  };
}
