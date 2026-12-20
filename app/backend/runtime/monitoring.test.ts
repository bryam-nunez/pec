import { expect, test } from "vite-plus/test";
import { makeMonitor } from "../operators/monitoring/effectful/metrics/implementations/memory";
test("window boundaries discard old observations and preserve route totals", () => {
  let now = 0;
  const metrics = makeMonitor(() => now);
  const end = metrics.request("chat");
  now = 47;
  end(502);
  now = 3600000;
  metrics.request("stations")(200);
  expect(metrics.read(1, false).traffic).toEqual({ requests: 1, errors: 0, p50: 1, p95: 1 });
  expect(metrics.read(6, false).traffic).toEqual({ requests: 2, errors: 1, p50: 1, p95: 50 });
  now = 86400000;
  metrics.request("fleet")(200);
  const data = metrics.read(24, false);
  expect(data.routes.find((row) => row.name === "chat")?.requests).toBe(0);
  expect(data.points).toHaveLength(60);
  expect(data.points.at(-1)?.requests).toBe(1);
  expect(data.traffic.requests).toBe(2);
});
test("multi-step model calls count separately from answers and usage reports", () => {
  let now = 0;
  const metrics = makeMonitor(() => now);
  const chat = metrics.chat();
  chat.call();
  chat.call();
  chat.tokens(30);
  now = 41;
  chat.first();
  now = 91;
  chat.first();
  chat.finish("completed");
  chat.finish("failed");
  metrics.chat().finish("cancelled");
  metrics.chat().finish("failed");
  expect(metrics.read(1, false).ai).toEqual({
    active: 0,
    completed: 1,
    failed: 1,
    cancelled: 1,
    calls: 2,
    tokens: 30,
    usage: 1,
    firstText: 50,
    duration: 100,
  });
});
test("two subscriptions share a single fleet snapshot without leaking train details", () => {
  const metrics = makeMonitor();
  const close = metrics.subscribe();
  metrics.subscribe();
  const updatedAt = "2026-12-20T14:00:00Z";
  const trains = [null, 0, 15, 16].map((delayMinutes, i) => ({
    delayMinutes,
    id: String(i),
    trainCode: "private-code",
    observedAt: updatedAt,
    latitude: 0,
    longitude: 0,
    fixSource: "gps",
  }));
  metrics.fleet({ updatedAt, trains });
  close();
  const data = metrics.read(1, false);
  expect(data).toMatchObject({
    connections: 1,
    streams: 2,
    snapshots: 1,
    railway: { total: 4, late: 2, unknown: 1, severe: 1, worst: 16 },
  });
  expect(JSON.stringify(data)).not.toContain("private-code");
  metrics.fleet(null);
  expect(metrics.read(1, false)).toMatchObject({ disconnects: 1, railway: null });
});
