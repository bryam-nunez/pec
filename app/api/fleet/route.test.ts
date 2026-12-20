import { Effect } from "effect";
import { expect, test } from "vite-plus/test";
import { currentFleet } from "@/app/backend/pipelines/current-fleet";
import { GET } from "./route";

const updatedAt = "2026-12-16T22:00:20Z";
const train = {
  id: "demo-00801",
  trainCode: "00801",
  latitude: 40.41,
  longitude: -3.69,
  observedAt: updatedAt,
  fixSource: "gps",
  delayMinutes: -2,
};
const next = { updatedAt, trains: [train] };

function connect(signal?: AbortSignal): ReadableStreamDefaultReader<string> {
  const response = GET(new Request("http://localhost/api/fleet", { signal }));
  expect(response.headers.get("content-type")).toContain("text/event-stream");
  expect(response.headers.get("cache-control")).toContain("no-store");
  expect(response.headers.get("x-accel-buffering")).toBe("no");
  if (!response.body) throw new Error("Missing fleet stream");
  return response.body.pipeThrough(new TextDecoderStream()).getReader();
}

test("streams the current fleet and future updates independently to each connection", async () => {
  const abort = new AbortController();
  const first = connect(abort.signal);
  expect((await first.read()).value).toBe("data: null\n\n");

  const empty = { updatedAt: "2026-12-16T22:00:00Z", trains: [] };
  Effect.runSync(currentFleet.publish(empty));
  const second = connect();
  const event = `data: ${JSON.stringify(empty)}\n\n`;
  expect((await first.read()).value).toBe(event);
  expect((await second.read()).value).toBe(event);

  Effect.runSync(currentFleet.publish(next));
  const update = `data: ${JSON.stringify(next)}\n\n`;
  expect((await first.read()).value).toBe(update);
  expect((await second.read()).value).toBe(update);

  abort.abort();
  expect((await first.read()).done).toBe(true);
  const latest = { ...empty, updatedAt: "2026-12-16T22:00:40Z" };
  Effect.runSync(currentFleet.publish(latest));
  expect((await second.read()).value).toBe(`data: ${JSON.stringify(latest)}\n\n`);
  await second.cancel();
});

test("clears every browser during an outage and resumes when a report arrives", async () => {
  const second = connect();
  await second.read();
  const update = `data: ${JSON.stringify(next)}\n\n`;
  Effect.runSync(currentFleet.disconnect);
  expect((await second.read()).value).toBe('data: "unavailable"\n\n');
  const late = connect();
  expect((await late.read()).value).toBe('data: "unavailable"\n\n');
  Effect.runSync(currentFleet.publish(next));
  expect((await late.read()).value).toBe(update);
  await late.cancel();
  await second.cancel();
});
