import { test, expect } from "vite-plus/test";
import { noticePatterns } from "./notice-patterns";
test("counts the whole feed, overlapping topics and repeated stations once per notice", () => {
  const notices = Array.from({ length: 11 }, (_, i) => ({
    id: String(i),
    message:
      i < 8
        ? "ASCENSOR ascensor"
        : i === 8
          ? "Igogailua"
          : i === 9
            ? "Obras, servicio por carretera"
            : "Aviso",
    stops: ["1", "1"],
    routes: [],
  }));
  const result = noticePatterns(
    {
      status: "published",
      source: "Renfe",
      asOf: "2026-12-20T12:00:00Z",
      total: 11,
      matching: 11,
      notices,
    },
    [{ name: "Atocha", code: "1" }],
  );
  expect(result).toMatchObject({
    total: 11,
    unclassified: 1,
    topics: [{ count: 9, examples: ["0", "1", "2"] }, { count: 1 }, { count: 1 }],
    repeatedStations: [{ label: "Atocha", count: 11 }],
  });
  expect(noticePatterns({ status: "outdated" }, [])).toEqual({ status: "outdated" });
});
