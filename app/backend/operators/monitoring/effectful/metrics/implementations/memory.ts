import { Effect } from "effect";
import {
  endpoints,
  type Endpoint,
  type Network,
  type Dashboard,
  type NoticeStatus,
  type Traffic,
  type Point,
} from "@/app/interfaces/monitoring";
import { accumulate } from "@/app/interfaces/fleet-history";
import type { FleetSnapshot } from "@/app/interfaces/fleet";
import type { Monitor, ChatTimer } from "../service";

const bounds = [
  1,
  5,
  10,
  25,
  50,
  100,
  250,
  500,
  1000,
  2000,
  5000,
  10000,
  30000,
  60000,
  120000,
  Infinity,
];
function histogram(): number[] {
  return bounds.map(() => 0);
}
function record(counts: number[], ms: number): void {
  counts[bounds.findIndex((limit) => ms <= limit)]++;
}
function percentile(counts: number[], fraction: number): number | null {
  let remaining = Math.ceil(counts.reduce((sum, n) => sum + n, 0) * fraction);
  if (!remaining) return null;
  const index = counts.findIndex((n) => (remaining -= n) <= 0);
  return Math.min(bounds[index], 120001);
}
function merge(target: number[], source: number[]): void {
  source.forEach((value, i) => {
    target[i] += value;
  });
}
type Route = { errors: number; times: number[] };
function traffic(rows: Route[]): Traffic {
  const times = histogram();
  let errors = 0;
  for (const row of rows) {
    errors += row.errors;
    merge(times, row.times);
  }
  return {
    requests: times.reduce((sum, n) => sum + n, 0),
    errors,
    p50: percentile(times, 0.5),
    p95: percentile(times, 0.95),
  };
}
function bucket(minute: number): Bucket {
  return {
    minute,
    routes: new Map(),
    streams: 0,
    disconnects: 0,
    snapshots: 0,
    network: null,
    completed: 0,
    failed: 0,
    cancelled: 0,
    calls: 0,
    tokens: 0,
    usage: 0,
    first: histogram(),
    duration: histogram(),
  };
}
type Bucket = {
  minute: number;
  routes: Map<Endpoint, Route>;
  streams: number;
  disconnects: number;
  snapshots: number;
  network: Network | null;
  completed: number;
  failed: number;
  cancelled: number;
  calls: number;
  tokens: number;
  usage: number;
  first: number[];
  duration: number[];
};
function rows(buckets: Bucket[]): Route[] {
  return buckets.flatMap((b) => Array.from(b.routes.values()));
}
function points(buckets: Bucket[], start: number, hours: number): Point[] {
  return Array.from({ length: 60 }, (_, i) => {
    const minute = start + i * hours;
    const group = buckets.filter((b) => b.minute >= minute && b.minute < minute + hours);
    const last = group.findLast((b) => b.snapshots > 0 || b.disconnects > 0)?.network;
    const { requests, errors, p95 } = traffic(rows(group));
    return {
      at: minute * 60000,
      requests,
      errors,
      latency: p95,
      late: last?.late ?? null,
      total: last?.total ?? null,
      calls: group.reduce((sum, b) => sum + b.calls, 0),
      tokens: group.reduce((sum, b) => sum + b.tokens, 0),
    };
  });
}
function usage(buckets: Bucket[], active: number): Dashboard["ai"] {
  const first = histogram(),
    duration = histogram();
  for (const b of buckets) {
    merge(first, b.first);
    merge(duration, b.duration);
  }
  return {
    active,
    completed: buckets.reduce((n, b) => n + b.completed, 0),
    cancelled: buckets.reduce((n, b) => n + b.cancelled, 0),
    failed: buckets.reduce((n, b) => n + b.failed, 0),
    calls: buckets.reduce((n, b) => n + b.calls, 0),
    tokens: buckets.reduce((n, b) => n + b.tokens, 0),
    usage: buckets.reduce((n, b) => n + b.usage, 0),
    firstText: percentile(first, 0.5),
    duration: percentile(duration, 0.5),
  };
}
function network(snapshot: FleetSnapshot): Network {
  const [sample] = accumulate([], snapshot);
  return {
    at: sample.at,
    total: sample.total,
    late: sample.late,
    unknown: sample.unknown,
    worst: sample.worstMinutes,
    severe: snapshot.trains.filter((train) => (train.delayMinutes ?? 0) > 15).length,
  };
}
function timers(
  current: () => Bucket,
  clock: () => number,
  live: { active: number; connections: number },
): Pick<Monitor, "request" | "chat" | "subscribe"> {
  function request(name: Endpoint): (status: number) => void {
    const start = clock();
    return (status) => {
      const routes = current().routes;
      const route = routes.get(name) ?? { errors: 0, times: histogram() };
      if (status >= 400) route.errors++;
      record(route.times, clock() - start);
      routes.set(name, route);
    };
  }
  function chat(): ChatTimer {
    return startChat(current, clock, live);
  }
  function subscribe(): () => void {
    current().streams++;
    live.connections++;
    return () => {
      live.connections--;
    };
  }
  return { request, chat, subscribe };
}
export function makeMonitor(clock: () => number = Date.now): Monitor {
  const started = clock();
  const ring: Bucket[] = [];
  const live = { active: 0, connections: 0 };
  let railway: Network | null = null,
    notices: NoticeStatus | null = null;
  function current(): Bucket {
    const minute = Math.floor(clock() / 60000);
    const index = minute % 1440;
    if (ring[index]?.minute !== minute) ring[index] = bucket(minute);
    return ring[index];
  }
  function fleet(snapshot: FleetSnapshot | null): void {
    const b = current();
    if (snapshot) b.snapshots++;
    else b.disconnects++;
    railway = snapshot ? network(snapshot) : null;
    b.network = railway;
  }
  function read(hours: number, recorded: boolean): Dashboard {
    const now = clock(),
      end = Math.floor(now / 60000),
      start = end - hours * 60 + 1;
    const { buckets, routes } = windowData(ring, start, end);
    return {
      now,
      started,
      hours,
      recorded,
      routes,
      traffic: traffic(rows(buckets)),
      points: points(buckets, start, hours),
      connections: live.connections,
      streams: buckets.reduce((n, b) => n + b.streams, 0),
      snapshots: buckets.reduce((n, b) => n + b.snapshots, 0),
      disconnects: buckets.reduce((n, b) => n + b.disconnects, 0),
      railway,
      notices,
      ai: usage(buckets, live.active),
    };
  }
  return {
    ...timers(current, clock, live),
    fleet,
    read,
    notices(value): void {
      notices = value;
    },
  };
}
function startChat(
  current: () => Bucket,
  clock: () => number,
  live: { active: number },
): ChatTimer {
  live.active++;
  const start = clock();
  let first = true,
    finished = false;
  return {
    call(): void {
      current().calls++;
    },
    tokens(n): void {
      const b = current();
      b.tokens += n;
      b.usage++;
    },
    first(): void {
      if (first) record(current().first, clock() - start);
      first = false;
    },
    finish(outcome): void {
      if (finished) return;
      finished = true;
      live.active--;
      const b = current();
      b[outcome]++;
      if (outcome === "completed") record(b.duration, clock() - start);
    },
  };
}
function windowData(
  ring: Bucket[],
  start: number,
  end: number,
): { buckets: Bucket[]; routes: Dashboard["routes"] } {
  const buckets = ring
    .filter((b) => b.minute >= start && b.minute <= end)
    .sort((a, b) => a.minute - b.minute);
  const routes = endpoints.map((name) => ({
    name,
    ...traffic(buckets.flatMap((b) => b.routes.get(name) ?? [])),
  }));
  return { buckets, routes };
}

export const hostHealth = Effect.sync(() => {
  const { rss, heapUsed, heapTotal } = process.memoryUsage();
  return { uptime: process.uptime(), rss, heapUsed, heapTotal };
});
