import { expect, test } from "vite-plus/test";
import { trainDelays } from "./train-delays";

const updatedAt = "2026-12-20T12:00:00Z";
const train = {
  id: "internal",
  trainCode: "0755",
  observedAt: updatedAt,
  latitude: 40,
  longitude: -3,
  fixSource: "test",
};

test("missing, empty and unreported delays are different states", () => {
  expect(trainDelays(null, false)).toEqual({ status: "unavailable" });
  expect(trainDelays({ updatedAt, trains: [] }, false)).toEqual({
    status: "live",
    updatedAt,
    total: 0,
    late: 0,
    unknownDelay: 0,
    mostDelayed: [],
  });
  const trains = [null, 0, -2].map((delayMinutes, i) => ({
    ...train,
    id: String(i),
    delayMinutes,
  }));
  expect(trainDelays({ updatedAt, trains }, false)).toMatchObject({
    total: 3,
    unknownDelay: 1,
    late: 0,
    mostDelayed: [],
  });
});

test("recorded reports count every late train and return the ten worst without changing fleet order", () => {
  const trains = Array.from({ length: 12 }, (_, i) => ({
    ...train,
    id: String(i),
    trainCode: "T" + i,
    delayMinutes: i + 1,
    line: "C1",
    originName: "West",
    destinationName: "East",
  }));
  const result = trainDelays({ updatedAt, trains }, true);
  expect(result).toMatchObject({ status: "recording", updatedAt, total: 12, late: 12 });
  if (result.status === "unavailable") throw new Error("Missing snapshot");
  expect(result.mostDelayed.map((t) => t.delayMinutes)).toEqual([12, 11, 10, 9, 8, 7, 6, 5, 4, 3]);
  expect(result.mostDelayed[0]).toEqual({
    trainCode: "T11",
    service: "C1",
    origin: "West",
    destination: "East",
    delayMinutes: 12,
  });
  expect(trains[0].delayMinutes).toBe(1);
});
