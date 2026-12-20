import { expect, test } from "vite-plus/test";
import { delayAlerts } from "./delay-alerts";
import { searchGuide } from "./guide";

test("groups severe delays by exact next stop and separates missing reports", () => {
  const updatedAt = "2026-12-20T12:00:00Z";
  const trains = [15, 16, 30, null, 40, 50].map((delayMinutes, i) => ({
    delayMinutes,
    observedAt: updatedAt,
    latitude: 40,
    longitude: -3,
    id: String(i),
    trainCode: "X" + i,
    fixSource: "test",
    nextStationName: "Central",
    ...(i === 5 ? {} : { nextStationCode: i === 4 ? "B" : "A" }),
  }));
  expect(delayAlerts({ trains, updatedAt }, true)).toEqual({
    status: "recording",
    updatedAt,
    total: 1,
    missingNextStop: 1,
    signals: [{ station: "Central", affected: 2, worstMinutes: 30, examples: ["X1", "X2"] }],
  });
  expect(delayAlerts(null, false)).toEqual({ status: "unavailable" });
  expect(delayAlerts({ trains: [], updatedAt }, false)).toMatchObject({ total: 0 });
});

test("retrieves a bounded set of traceable passages and abstains without evidence", () => {
  const hits = searchGuide("scheduled stops");
  expect(hits.length).toBeLessThanOrEqual(3);
  expect(hits[0].source).toContain("docs/railway-data.md");
  expect(hits[0].excerpt).toMatch(/scheduled stops/i);
  expect(searchGuide("evacuation protocol")).toEqual([]);
});
