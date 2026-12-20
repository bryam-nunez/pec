import { expect, test } from "vite-plus/test";
import type { TrainPosition } from "../../../../interfaces/fleet";
import { fleetParser } from "./fleet-parser";

test("preserves service labels and ignores malformed optional metadata without losing a train", () => {
  const updatedAt = "2026-12-19T14:40:48Z";
  const report = {
    trainCode: "00606",
    timestamp: updatedAt,
    latitude: 40,
    longitude: -3,
    fixSource: "gps",
    delayMinutes: 0,
  };
  const labels = { line: "C4", productName: "Cercanías", productColor: "#e12e3a" };
  const trains = [
    { ...report, ...labels, id: "local" },
    { ...report, id: "other", line: null, productName: 42, productColor: {} },
  ];
  const received: TrainPosition[] = [];
  const parse = fleetParser((fleet) => received.push(...fleet.trains));
  parse("event: fleet\ndata: " + JSON.stringify({ updatedAt, trains }) + "\n\n");
  expect(received).toHaveLength(2);
  expect(received[0]).toMatchObject(labels);
  expect(received[1]).not.toHaveProperty("line");
});
