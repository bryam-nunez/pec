import { Schema } from "effect";
export const endpoints = ["fleet", "trains", "stations", "notices", "model", "chat"] as const;
export type Endpoint = (typeof endpoints)[number];
const count = Schema.Finite;
const optional = Schema.NullOr(count);
const traffic = Schema.Struct({ requests: count, errors: count, p50: optional, p95: optional });
export type Traffic = typeof traffic.Type;
const network = Schema.Struct({
  at: Schema.String,
  total: count,
  late: count,
  unknown: count,
  severe: count,
  worst: optional,
});
export type Network = typeof network.Type;
const noticeStatus = Schema.Struct({
  status: Schema.String,
  retrySeconds: Schema.optionalKey(count),
  asOf: Schema.optionalKey(Schema.String),
  count: Schema.optionalKey(count),
});
export type NoticeStatus = typeof noticeStatus.Type;
const point = Schema.Struct({
  at: count,
  requests: count,
  errors: count,
  calls: count,
  tokens: count,
  late: optional,
  total: optional,
  latency: optional,
});
export type Point = typeof point.Type;
export const dashboard = Schema.Struct({
  now: count,
  started: count,
  hours: count,
  traffic,
  routes: Schema.Array(Schema.Struct({ ...traffic.fields, name: Schema.Literals(endpoints) })),
  points: Schema.Array(point),
  connections: count,
  streams: count,
  disconnects: count,
  snapshots: count,
  railway: Schema.NullOr(network),
  recorded: Schema.Boolean,
  notices: Schema.NullOr(noticeStatus),
  ai: Schema.Struct({
    completed: count,
    cancelled: count,
    failed: count,
    calls: count,
    tokens: count,
    usage: count,
    firstText: optional,
    duration: optional,
    active: count,
  }),
});
export type Dashboard = typeof dashboard.Type;
export const overviewReport = Schema.Struct({
  host: Schema.Struct({ uptime: count, rss: count, heapUsed: count, heapTotal: count }),
  ...dashboard.fields,
  operations: Schema.Struct({
    jobs: count,
    waitMs: optional,
    providerMs: optional,
    requests: count,
    retries: count,
    errors: count,
    hits: count,
    misses: count,
    stale: count,
    joined: count,
  }),
});
export type Overview = typeof overviewReport.Type;
