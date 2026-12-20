import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vite-plus/test";
import { ControlCenter } from "./control-center";
import { exampleFleet } from "./example-fleet";
import { LiveControlCenter } from "./live-control-center";
import { Summary } from "./summary";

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

test("hides the count during an outage", () => {
  const page = renderToStaticMarkup(
    <ControlCenter fleet={exampleFleet(102)} warning="Reconnecting…" />,
  );
  expect(page).not.toContain("102 trains");
  expect(page).toContain("Reconnecting…");
});

test("identifies recorded snapshots in the header", () => {
  const page = renderToStaticMarkup(<LiveControlCenter recorded initialFleet={exampleFleet(1)} />);
  expect(page).toContain("Recording · ");
  expect(page).not.toContain("Live feed");
});

test("chat stays disabled while the assistant checks configuration", () => {
  const page = renderToStaticMarkup(<ControlCenter fleet={exampleFleet(1)} />);
  expect(page).toContain('aria-label="Question for the assistant"');
  expect(page).toMatch(/AI assistant<\/h2><button[^>]*aria-label="Model settings"/);
  expect(page).toContain('aria-haspopup="dialog"');
  expect(page).toContain('aria-labelledby="model-title"');
  expect(page).toContain("Checking AI configuration");
  expect(page).not.toContain("Ask about your journey");
  expect(page).not.toContain("Which trains are running late?");
  expect(page).toMatch(/<fieldset disabled=""[^>]*>.*Question for the assistant/);
  expect(page).toMatch(/<textarea[^>]*rows="1"/);
  expect(page).toMatch(/<button disabled=""[^>]*aria-label="Send message"[^>]*><svg/);
  expect(page.indexOf("AI can make mistakes.")).toBeGreaterThan(page.indexOf("Send message"));
});

test("the assistant has its own panel and map controls stay available", () => {
  const page = renderToStaticMarkup(<ControlCenter fleet={exampleFleet(3)} />);
  const header = page.slice(0, page.indexOf("</header>"));
  const panel = page.slice(page.indexOf("<aside"), page.indexOf("<footer"));
  expect(header).not.toContain('role="combobox"');
  expect(panel).not.toContain('role="combobox"');
  expect(panel).toContain('aria-label="Question for the assistant"');
  expect(panel).not.toContain('id="search-mode"');
  expect(panel).toContain('aria-label="AI assistant"');
  expect(panel).not.toContain("Stops at");
  expect(header).not.toContain('id="filters"');
  const map = page.slice(page.indexOf("<main"), page.indexOf("</main>"));
  expect(map).toMatch(/<button[^>]*id="filters"[^>]*aria-label="Filters"/);
  expect(page.slice(page.indexOf("<footer"))).toContain('aria-pressed="false"');
});

test("the network footer contains removable filters even when no trains match", () => {
  const footer = renderToStaticMarkup(
    <Summary
      filters={[
        { field: "Service", value: "Alvia" },
        { field: "Line", value: "C2" },
      ]}
      visible={[]}
      total={307}
      apply={() => undefined}
      select={() => undefined}
    />,
  );
  expect(footer).toContain("0 of 307 trains");
  expect(footer).toContain("Remove Service filter Alvia");
  expect(footer).toContain("Clear all");
});
