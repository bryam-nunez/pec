import { expect, test } from "vite-plus/test";
import { liveService } from "../../interfaces/stations";
import { callsAt, catalog } from "./stations";
import type { LoadTimetable } from "./timetable";

const key = "commuter:001";
const table: NonNullable<Awaited<ReturnType<LoadTimetable>>> = {
  date: "2026-12-19",
  railOnly: true,
  stations: { a: "Start", b: "Middle", c: "End" },
  trips: { [key]: [["a", "b", "c"]] },
  times: {
    [key]: [
      [
        ["09:59", "10:00"],
        ["10:20", "10:22"],
        ["10:40", "10:41"],
      ],
    ],
  },
};
const train = {
  id: "one",
  trainCode: "101",
  type: "commuter",
  tripId: "001",
  observedAt: "2026-12-19T09:18:00Z",
  originCode: "a",
  destinationCode: "c",
  nextStationCode: "b",
  latitude: 40,
  longitude: -3,
  fixSource: "gps",
  delayMinutes: 3,
} as const;

test("show only valid scheduled calls and keep old indexes usable", () => {
  expect(catalog(table)).toHaveLength(3);
  expect(callsAt(table, "a")?.[0].arrival).toBe("");
  expect(callsAt(table, "c")?.[0].departure).toBe("");
  expect(callsAt(table, "b")?.[0]).toMatchObject({ arrival: "10:20", departure: "10:22" });
  expect(callsAt({ ...table, times: undefined }, "b")).toBeUndefined();
  expect(callsAt(table, "missing")).toBeUndefined();
});

test("only link a scheduled call to an unambiguous live service", () => {
  const call = callsAt(table, "b")?.[0];
  if (!call) throw Error("Missing scheduled call");
  expect(liveService(call, [train], table.date)).toBe(train);
  expect(liveService(call, [train], "2026-12-20")).toBeUndefined();
  expect(liveService(call, [train, { ...train, id: "two" }], table.date)).toBeUndefined();
  expect(liveService(call, [{ ...train, nextStationCode: "other" }], table.date)).toBeUndefined();
  expect(liveService({ ...call, unique: false }, [train], table.date)).toBeUndefined();
});
