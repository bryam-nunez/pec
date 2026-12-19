import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vite-plus/test";
import { ControlCenter } from "./control-center";
import { exampleFleet } from "./example-fleet";
import { LiveControlCenter } from "./live-control-center";

test("keeps the railway map available while waiting for the first report", () => {
  const page = renderToStaticMarkup(<ControlCenter fleet={null} />);
  expect(page).toContain('aria-label="Railway map"');
  expect(page).toContain("Waiting for fleet data");
  expect(page).not.toContain("0 trains");
});

test.each([
  [0, "0 trains"],
  [1, "1 train"],
  [10, "10 trains"],
] as const)("shows the reported count of %i", (trainCount, label) => {
  const page = renderToStaticMarkup(
    <LiveControlCenter recorded={false} initialFleet={exampleFleet(trainCount)} />,
  );
  expect(page).toContain(`>${label}<`);
  expect(page).not.toContain("Waiting for fleet data");
});

test("warns that the last count may be stale while reconnecting", () => {
  const page = renderToStaticMarkup(
    <ControlCenter fleet={exampleFleet(102)} warning="Reconnecting…" />,
  );
  expect(page).toContain("102 trains · Reconnecting…");
});

test("identifies recorded snapshots in the header", () => {
  const page = renderToStaticMarkup(<LiveControlCenter recorded initialFleet={exampleFleet(1)} />);
  expect(page).toContain("Recording · ");
  expect(page).not.toContain("Live feed");
});
