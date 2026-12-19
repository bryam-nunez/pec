import { Effect } from "effect";
import { expect, test, vi } from "vite-plus/test";
import { railwayData } from "@/app/backend/ingestion/railway-data";
import { currentFleet } from "@/app/backend/pipelines/current-fleet";
import { GET } from "./route";

function load(id: string): Promise<Response> {
  return GET(new Request("http://localhost/api/trains/" + id), { params: Promise.resolve({ id }) });
}

test("only departure from the live fleet makes a train unavailable", async () => {
  const absent = await load("absent");
  expect(absent.status).toBe(404);
  const updatedAt = "2026-12-19T14:40:48Z";
  const live = {
    id: "c-live",
    trainCode: "27644",
    destinationCode: "70200",
    observedAt: updatedAt,
    fixSource: "gps",
    delayMinutes: 7,
    latitude: 40,
    longitude: -3,
  };
  Effect.runSync(currentFleet.publish({ updatedAt, trains: [live] }));
  const response = await load(live.id);
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(await response.json()).toMatchObject({ live, itinerary: { reason: "unverified-rail" } });
  const path = await GET(new Request("http://localhost/api/trains/c-live?view=path"), {
    params: Promise.resolve({ id: live.id }),
  });
  expect(await path.json()).toEqual({ live, path: null });
});

test("discard a completed lookup if SSE changes the journey in flight", async () => {
  const updatedAt = "2026-12-19T14:40:48Z";
  const live = {
    id: "c-transition",
    trainCode: "27644",
    destinationCode: "17000",
    observedAt: updatedAt,
    fixSource: "gps",
    delayMinutes: 7,
    latitude: 40,
    longitude: -3,
  };
  const changed = { ...live, destinationCode: "70200", delayMinutes: 2 };
  Effect.runSync(currentFleet.publish({ updatedAt, trains: [live] }));
  const find = vi.spyOn(railwayData.passenger, "journey").mockImplementation(() =>
    Effect.sync(() => {
      Effect.runSync(currentFleet.publish({ updatedAt, trains: [changed] }));
      return { live, itinerary: { stale: false, ageMs: 0, detail: null } };
    }),
  );
  try {
    expect(await (await load(live.id)).json()).toEqual({ live: changed, itinerary: null });
  } finally {
    find.mockRestore();
  }
});
