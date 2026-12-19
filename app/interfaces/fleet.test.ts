import { Schema } from "effect";
import { expect, test } from "vite-plus/test";
import { FleetSnapshot, type TrainPosition } from "./fleet.ts";

const decode = Schema.decodeUnknownSync(FleetSnapshot);
const updatedAt = "2026-05-01T10:00:00Z";
const train: TrainPosition = {
  id: "demo-00801",
  trainCode: "00801",
  latitude: 40.41,
  longitude: -3.69,
  observedAt: "2026-05-01T09:59:53.125Z",
  fixSource: "gps",
  delayMinutes: -2,
};

test("keeps the train code, early arrival and observation time while dropping provider extras", () => {
  const snapshot = decode({
    updatedAt,
    count: 99,
    trains: [{ ...train, rollingStock: "Example" }],
  });
  expect(snapshot).toStrictEqual({ updatedAt, trains: [train] });
});

test("supports a synthetic position with unknown delay and no GPS fix time", () => {
  const synthetic = { ...train, fixSource: "synthetic", delayMinutes: null };
  expect(decode({ updatedAt, trains: [synthetic] }).trains).toEqual([synthetic]);
});

test("an empty fleet is valid but a missing fleet is invalid", () => {
  expect(decode({ updatedAt, trains: [] }).trains).toEqual([]);
  expect(() => decode({ updatedAt })).toThrow("trains");
});

test("uses the position id for uniqueness even if two trains share a display code", () => {
  const second = { ...train, id: "other" };
  expect(decode({ updatedAt, trains: [train, second] }).trains).toHaveLength(2);
  expect(() => decode({ updatedAt, trains: [train, { ...train, latitude: 41 }] })).toThrow(
    "unique id",
  );
});

test("rejects a publication time without a timezone", () => {
  expect(() => decode({ updatedAt: "2026-05-01T10:00:00", trains: [] })).toThrow("updatedAt");
});

test.each([
  { id: " " },
  { trainCode: 801 },
  { type: "unknown" },
  { tripId: " " },
  { destinationCode: 123 },
  { latitude: -91 },
  { longitude: 181 },
  { latitude: Number.NaN },
  { observedAt: "2026-02-30T10:00:00Z" },
  { fixSource: "" },
  { delayMinutes: 0.5 },
])("rejects invalid train fields %j", (fields) => {
  expect(() => decode({ updatedAt, trains: [{ ...train, ...fields }] })).toThrow(
    Object.keys(fields).join(""),
  );
});
