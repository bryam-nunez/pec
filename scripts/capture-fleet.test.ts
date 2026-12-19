import { expect, test } from "vite-plus/test";
import type { FleetSnapshot } from "../app/interfaces/fleet.ts";
import { fleetParser } from "./capture-fleet.ts";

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
