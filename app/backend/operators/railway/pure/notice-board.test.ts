import type { Notices } from "../../../../interfaces/notices";
import { test, expect } from "vite-plus/test";
import { noticeBoard, noticeCoverage } from "./notice-board";
import type { Timetable } from "./timetable-schema";
import { published } from "../../intelligence/pure/notices";

const table: Timetable = {
  date: "2026-12-20",
  railOnly: true,
  trips: {},
  stations: { A: "Atocha" },
  coordinates: { A: [-3, 40] },
  noticeRoutes: {
    Madrid: { label: "C3", shapes: ["X"] },
    Elsewhere: { label: "C3", shapes: ["Y"] },
  },
  shapes: {
    X: [
      [-3, 40],
      [-3, 41],
    ],
    Y: [
      [1, 41],
      [1, 42],
    ],
  },
};
const item = { id: "official", message: "Change", stops: ["A"], routes: ["Madrid"] };
test("highlights only exact station and route IDs even with shared labels", () => {
  expect(noticeCoverage(item, table)).toEqual({
    id: "official",
    points: [[-3, 40]],
    paths: [table.shapes?.X],
    missing: false,
  });
  expect(noticeCoverage(item)).toEqual({ id: "official", points: [], paths: [], missing: true });
  expect(
    noticeBoard(
      {
        status: "published",
        asOf: "2026-12-20T12:00:00Z",
        source: "Renfe",
        total: 1,
        matching: 1,
        notices: [item],
      },
      table,
    ),
  ).toMatchObject({ items: [{ stations: ["Atocha"], lines: ["C3"] }] });
});

test("the board lists every active notice and attachments resolve one exact active ID", () => {
  const feed: Notices = {
    header: { timestamp: "100" },
    entity: Array.from({ length: 12 }, (_, i) => ({
      id: String(i),
      alert: {
        informedEntity: [],
        activePeriod: [{ end: i ? "101" : "100" }],
        descriptionText: { translation: [{ text: "Alert " + i }] },
      },
    })),
  };
  const excerpt = published(feed, "", 100000);
  expect(excerpt.status === "published" && excerpt.notices).toHaveLength(8);
  const all = published(feed, "", 100000, { board: true });
  expect(all.status === "published" && all.notices).toHaveLength(11);
  expect(published(feed, "", 100000, { id: "11" })).toMatchObject({
    matching: 1,
    notices: [{ message: "Alert 11" }],
  });
  expect(published(feed, "", 100000, { id: "0" })).toMatchObject({ matching: 0, notices: [] });
  expect(noticeBoard({ status: "recording" })).toEqual({ status: "recording" });
});

test("one Renfe ID spanning multiple groups has one card and the union of affected routes", () => {
  const feed: Notices = {
    header: { timestamp: "100" },
    entity: ["A", "B"].map((routeId) => ({
      id: "same",
      alert: {
        descriptionText: { translation: [{ text: "Notice" }] },
        informedEntity: [{ routeId }],
      },
    })),
  };
  expect(published(feed, "", 100000, { id: "same" })).toMatchObject({
    total: 1,
    matching: 1,
    notices: [{ routes: ["A", "B"], message: "Notice" }],
  });
});
