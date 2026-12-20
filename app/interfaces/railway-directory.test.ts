import { expect, test } from "vite-plus/test";
import { directory } from "./railway-directory";

test("search exposes paged public services and matching station names without internal IDs", () => {
  const updatedAt = "2026-12-20T12:00:00Z";
  const trains = Array.from({ length: 12 }, (_, i) => ({
    id: "private-" + i,
    trainCode: "15888",
    line: i ? "R11" : "Regional",
    destinationCode: "17000",
    observedAt: updatedAt,
    latitude: 42,
    longitude: 3,
    fixSource: "test",
    delayMinutes: null,
  }));
  const fleet = { updatedAt, trains };
  const stations = [{ name: "Madrid-Chamartín", code: "17000", point: [-3.68, 40.47] as const }];
  const first = directory({ query: "Madrid central station", offset: 0 }, stations, fleet, true);
  expect(first.stations).toEqual([{ name: "Madrid-Chamartín", code: "17000" }]);
  expect(first.trainsFound).toBe(12);
  expect(first.trains).toHaveLength(10);
  expect(JSON.stringify(first)).not.toContain("private-");
  expect(directory({ query: "15888", offset: 10 }, stations, fleet, false).trains).toHaveLength(2);
});
