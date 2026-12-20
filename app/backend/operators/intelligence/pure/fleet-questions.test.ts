import { expect, test } from "vite-plus/test";
import { byNumber } from "./number";
import { lineDelays } from "./line";
import { distribution } from "./distribution";
import { destinations } from "./destinations";

const updatedAt = "2026-12-20T12:00:00Z";
const trains = [-1, 0, 1, 5, 6, 15, 16, 30, 31, null, null, null].map((delayMinutes, i) => ({
  id: "internal-" + i,
  trainCode: "017",
  delayMinutes,
  latitude: 40,
  longitude: -3,
  observedAt: updatedAt,
  fixSource: "test",
  line: i < 4 ? "C1" : "C10",
  destinationCode: i < 4 ? "first" : i < 6 ? "second" : undefined,
  destinationName: "Central",
}));
const snapshot = { updatedAt, trains };

test("matches the exact public number, preserves ambiguity and caps the sample", () => {
  expect(byNumber(snapshot, "17", false)).toMatchObject({ total: 0 });
  const report = byNumber(snapshot, "017", true);
  expect(report).toMatchObject({ status: "recording", total: 12 });
  if (report.status === "unavailable") throw new Error("Missing snapshot");
  expect(report.matches).toHaveLength(10);
  expect(JSON.stringify(report)).not.toContain("internal-");
});

test("line scope is exact and an empty line differs from a missing line", () => {
  expect(lineDelays(snapshot, "C1", false)).toMatchObject({ total: 4, late: 2 });
  expect(lineDelays(snapshot, "C2", false)).toMatchObject({ total: 0 });
  expect(lineDelays(snapshot, undefined, false)).toEqual({ status: "no-selection" });
});

test("uses inclusive delay bounds and separates missing reports", () => {
  const report = distribution(snapshot, false);
  if (report.status === "unavailable") throw new Error("Missing snapshot");
  expect(report.counts.map((row) => row.trains)).toEqual([2, 2, 2, 2, 1, 3]);
});

test("different codes with the same name remain separate and missing codes stay ungrouped", () => {
  expect(destinations(snapshot, false)).toMatchObject({
    totalGroups: 2,
    unlocatedLate: 3,
    groups: [
      { late: 2, worstMinutes: 15 },
      { late: 2, worstMinutes: 5 },
    ],
  });
  expect(destinations(null, true)).toEqual({ status: "unavailable" });
});
