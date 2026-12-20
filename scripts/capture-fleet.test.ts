import { Effect, Stream } from "effect";
import { expect, test } from "vite-plus/test";
import { replayFleet } from "../app/backend/operators/ingestion/effectful/fleet-source/implementations/replay-fleet.ts";
import type { FleetSnapshot } from "../app/interfaces/fleet.ts";
import { fleetParser } from "../app/backend/operators/ingestion/pure/fleet-parser.ts";

const train = {
  id: "demo-00801",
  trainCode: "00801",
  latitude: 40,
  longitude: -3,
  timestamp: "2026-12-16T23:48:08+01:00",
  fixSource: "feed",
  delayMinutes: -2,
  productName: "Example",
};

function event(trains: unknown[]): string {
  const data = JSON.stringify({ updatedAt: "2026-12-16T22:48:27.129594474Z", trains });
  return `event: fleet\r\ndata: ${data}\r\n\r\n`;
}

test("records complete fleet events across chunks and ignores connection and keepalive messages", () => {
  const snapshots: FleetSnapshot[] = [];
  const feed = fleetParser((snapshot) => snapshots.push(snapshot));
  const first = event([train]);
  feed('event: connected\ndata: {"filter":"all"}\n\n: keepalive\n\n');
  feed(first.slice(0, 60));
  expect(snapshots).toHaveLength(0);
  feed(first.slice(60) + event([]));
  expect(snapshots).toStrictEqual([
    {
      updatedAt: "2026-12-16T22:48:27.129Z",
      trains: [
        {
          id: "demo-00801",
          trainCode: "00801",
          productName: "Example",
          latitude: 40,
          longitude: -3,
          observedAt: "2026-12-16T22:48:08.000Z",
          fixSource: "feed",
          delayMinutes: -2,
        },
      ],
    },
    { updatedAt: "2026-12-16T22:48:27.129Z", trains: [] },
  ]);
});

test("preserves journey details through capture and replay with and without a trip ID", async () => {
  const commuter = {
    id: "c-1052S75517C2",
    trainCode: "75517",
    type: "commuter",
    tripId: "1052S75517C2",
    originCode: "70200",
    originName: "Guadalajara",
    destinationCode: "10203",
    destinationName: "El Escorial",
    nextStationCode: "70104",
    nextStationName: "Meco",
  };
  const express = {
    id: "ld-03153",
    trainCode: "03153",
    type: "long_distance",
    originCode: "60000",
    destinationCode: "71801",
    nextStationCode: "70600",
  };
  const lines: string[] = [];
  const feed = fleetParser((snapshot) => lines.push(JSON.stringify(snapshot)));
  feed(
    event([
      { ...train, ...commuter, nextStationName: "Meco " },
      { ...train, ...express },
    ]),
  );

  const [snapshot] = await Effect.runPromise(Stream.runCollect(replayFleet(lines.join("\n"))));
  expect(snapshot.trains).toMatchObject([commuter, express]);
  expect(snapshot.trains[1]).not.toHaveProperty("tripId");
});

test("blank station codes keep the train and the rest of the live fleet visible", () => {
  const snapshots: FleetSnapshot[] = [];
  const feed = fleetParser((snapshot) => snapshots.push(snapshot));
  feed(
    event([
      train,
      {
        ...train,
        id: "c-SPECIAL_10_91830C8",
        trainCode: "91830",
        originCode: "10101",
        destinationCode: "",
        nextStationCode: "  ",
      },
    ]),
  );
  expect(snapshots[0].trains).toHaveLength(2);
  const special = snapshots[0].trains[1];
  expect(special.originCode).toBe("10101");
  expect(special).not.toHaveProperty("destinationCode");
  expect(special).not.toHaveProperty("nextStationCode");
  expect(() => feed(event([{ ...train, id: "" }]))).toThrow("id");
});

test("rejects malformed or duplicate trains before saving the snapshot", () => {
  const snapshots: FleetSnapshot[] = [];
  const save = (snapshot: FleetSnapshot): number => snapshots.push(snapshot);
  expect(() => fleetParser(save)(event([{ ...train, timestamp: "2026-12-16T23:48:08" }]))).toThrow(
    "timestamp",
  );
  expect(() => fleetParser(save)(event([{ ...train, latitude: 100 }]))).toThrow("latitude");
  expect(() => fleetParser(save)(event([train, train]))).toThrow("unique id");
  expect(snapshots).toHaveLength(0);
});
