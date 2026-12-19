import { Effect } from "effect";
import { expect, test, vi } from "vite-plus/test";
import { railwayData } from "@/app/backend/ingestion/railway-data";
import { currentFleet } from "@/app/backend/pipelines/current-fleet";
import { GET } from "./route";

function load(id: string): Promise<Response> {
  return GET(new Request("http://localhost/api/trains/" + id), { params: Promise.resolve({ id }) });
}

test("only current trains reach passenger lookups and mismatched responses stay hidden", async () => {
  const updatedAt = "2026-12-19T14:40:48Z";
  const train = {
    id: "c-1052S75517C2",
    trainCode: "75517",
    observedAt: updatedAt,
    fixSource: "gps",
    delayMinutes: 0,
    latitude: 40,
    longitude: -3,
  };
  Effect.runSync(currentFleet.publish({ updatedAt, trains: [train] }));
  const detail = { trainCode: "75517", originCode: "70200", destinationCode: "10203", stops: [] };
  const reply = { detail, stale: true, ageMs: 70_000 };
  const itinerary = vi
    .spyOn(railwayData.passenger, "itinerary")
    .mockReturnValue(Effect.succeed(reply));
  try {
    expect((await load("absent")).status).toBe(404);
    expect(itinerary).not.toHaveBeenCalled();
    const response = await load(train.id);
    expect(itinerary).toHaveBeenCalledWith(train);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual(reply);
    itinerary.mockReturnValue(
      Effect.succeed({ ...reply, detail: { ...detail, trainCode: "12345" } }),
    );
    expect((await load(train.id)).status).toBe(502);
  } finally {
    itinerary.mockRestore();
  }
});
