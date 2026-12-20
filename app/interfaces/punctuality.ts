import { Schema } from "effect";

export const period = Schema.Literals(["7d", "30d", "90d"]);
export type Period = typeof period.Type;
const percent = Schema.Finite.check(Schema.isBetween({ minimum: 0, maximum: 100 }));
const day = Schema.String.check(Schema.isPattern(/^\d{4}-\d{2}-\d{2}$/));
const metrics = Schema.Struct({
  window: period,
  from: day,
  to: day,
  daysWithData: Schema.Int,
  departures: Schema.Int,
  onTimePercent: percent,
  avgDelay: Schema.Finite,
  severePercent: percent,
});
const thresholds = Schema.Struct({ commuterMinutes: Schema.Int, longDistanceMinutes: Schema.Int });
export const punctuality = Schema.Struct({
  generatedAt: Schema.NonEmptyString,
  thresholds,
  windows: Schema.Array(metrics),
});
export const historyReport = Schema.Union([
  Schema.Struct({ status: Schema.Literal("unavailable") }),
  Schema.Struct({
    status: Schema.Literal("published"),
    source: Schema.String,
    generatedAt: Schema.String,
    thresholds,
    summary: metrics,
  }),
]);
export type HistoryReport = typeof historyReport.Type;

export function summarizeHistory(data: typeof punctuality.Type, window: Period): HistoryReport {
  const summary = data.windows.find((item) => item.window === window);
  if (
    !summary ||
    summary.departures <= 0 ||
    summary.daysWithData <= 0 ||
    summary.daysWithData > Number.parseInt(window, 10) ||
    summary.from > summary.to
  )
    return { status: "unavailable" };
  return {
    status: "published",
    source:
      "RadarDeTrenes · Renfe departures · https://radardetrenes.com/api/v1/stats/punctuality?window=" +
      window,
    generatedAt: data.generatedAt,
    thresholds: data.thresholds,
    summary,
  };
}
