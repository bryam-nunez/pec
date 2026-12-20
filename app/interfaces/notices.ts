import { Schema } from "effect";
const seconds = Schema.String.check(Schema.isPattern(/^\d{1,11}$/));
const period = Schema.Struct({
  start: Schema.optionalKey(seconds),
  end: Schema.optionalKey(seconds),
});
const entity = Schema.Struct({
  stopId: Schema.optionalKey(Schema.String),
  routeId: Schema.optionalKey(Schema.String),
});
const text = Schema.Struct({
  text: Schema.NonEmptyString,
  language: Schema.optionalKey(Schema.String),
});
export const notices = Schema.Struct({
  header: Schema.Struct({ timestamp: seconds }),
  entity: Schema.Array(
    Schema.Struct({
      id: Schema.NonEmptyString,
      alert: Schema.Struct({
        activePeriod: Schema.optionalKey(Schema.Array(period)),
        informedEntity: Schema.Array(entity),
        descriptionText: Schema.Struct({ translation: Schema.NonEmptyArray(text) }),
      }),
    }),
  ),
});
export type Notices = typeof notices.Type;
export const noticeSource =
  "Renfe · Cercanías · https://data.renfe.com/es/dataset/incidencias-avisos";
export const noticeReport = Schema.Union([
  Schema.Struct({ status: Schema.Literals(["unavailable", "recording", "outdated"]) }),
  Schema.Struct({
    status: Schema.Literal("published"),
    source: Schema.String,
    asOf: Schema.String,
    total: Schema.Int,
    matching: Schema.Int,
    notices: Schema.Array(
      Schema.Struct({
        id: Schema.String,
        message: Schema.String,
        stops: Schema.Array(Schema.String),
        routes: Schema.Array(Schema.String),
      }),
    ),
  }),
]);

export type NoticeReport = typeof noticeReport.Type;
export type Notice = Extract<NoticeReport, { status: "published" }>["notices"][number];
