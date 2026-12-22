import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vite-plus/test";
import { exampleFleet } from "./example-fleet";
import { JourneyStops } from "./train-journey";
import { TrainPanel } from "./train-panel";

test("a selected train opens directly while the itinerary loads", () => {
  const [first, second] = exampleFleet(2).trains;

  const page = renderToStaticMarkup(
    <TrainPanel
      train={{ ...first, destinationName: "El Escorial", nextStationName: "Meco" }}
      onSelect={() => undefined}
    />,
  );
  expect(page).not.toContain("Back to trains");
  expect(page).toContain("El Escorial");
  expect(page).toContain("Meco");
  expect(page).not.toContain(second.trainCode);
});

test("warns when the reported stops end before the destination even if the header matches", () => {
  const train = { ...exampleFleet(1).trains[0], trainCode: "75517", destinationCode: "10203" };
  const detail = {
    trainCode: train.trainCode,
    originCode: "70200",
    destinationCode: "10203",
    stops: [
      { stationCode: "70200", stationName: "Guadalajara" },
      { stationCode: "17000", stationName: "Madrid-Chamartín" },
    ],
  };
  const page = renderToStaticMarkup(
    <JourneyStops train={train} state={{ stale: true, ageMs: 91_000, detail }} />,
  );
  expect(page).toContain("Madrid-Chamartín");
  expect(page).toContain("only part of the journey");
  expect(page).toContain("91 seconds old");
});

test("labels local stops as scheduled and includes their service date", () => {
  const train = exampleFleet(1).trains[0];
  const detail = {
    trainCode: train.trainCode,
    originCode: "01",
    destinationCode: "03",
    stops: [{ stationCode: "01" }, { stationCode: "03" }],
  };
  const page = renderToStaticMarkup(
    <JourneyStops train={train} state={{ scheduledFor: "2026-12-19", detail }} />,
  );
  expect(page).toContain("Scheduled stops · Renfe · 2026-12-19");
  expect(page).not.toContain("Refresh failed");
});

test("no stop list is shown without a verified rail service", () => {
  const train = exampleFleet(1).trains[0];
  const page = renderToStaticMarkup(
    <JourneyStops train={train} state={{ detail: null, reason: "unverified-rail" }} />,
  );
  expect(page).toContain("No verified train-only itinerary available");
  expect(page).not.toContain("<ol");
});

test("the fleet destination and the scheduled boundary remain distinct", () => {
  const train = {
    ...exampleFleet(1).trains[0],
    trainCode: "27644",
    originCode: "12006",
    destinationCode: "70200",
    destinationName: "Guadalajara",
  };
  const detail = {
    trainCode: train.trainCode,
    originCode: "12006",
    destinationCode: "17000",
    stops: [{ stationCode: "12006" }, { stationCode: "17000", stationName: "Chamartín" }],
  };
  const page = renderToStaticMarkup(
    <JourneyStops
      train={train}
      state={{ scheduledFor: "2026-12-19", coverage: "prefix", detail }}
    />,
  );
  expect(page).toContain("Scheduled stops end at Chamartín");
  expect(page).toContain("Later stops are unconfirmed.");
  expect(page).not.toContain("only part of the journey");
});

test("the heading leads with line and destination and keeps the number secondary", () => {
  const train = {
    ...exampleFleet(1).trains[0],
    line: "C4",
    productColor: "#e12e3a",
    productName: "Cercanías",
    destinationName: "Sevilla",
    nextStationName: "Padre Pío",
  };
  const page = renderToStaticMarkup(<TrainPanel train={train} onSelect={() => undefined} />);
  expect(page).toMatch(/<h2[^>]*>.*C4.*Sevilla.*<\/h2>/);
  expect(page).toContain("background-color:#e12e3a");
  expect(page).toContain("Cercanías");
  expect(page).toContain("00001");
  expect(page).toContain("Padre Pío");
});

test("service names work without line codes and unsafe colors fall back to black", () => {
  const train = {
    ...exampleFleet(1).trains[0],
    productName: "Alvia",
    productColor: "url(example)",
    destinationName: "Madrid",
    trainCode: "00606",
  };
  const page = renderToStaticMarkup(<TrainPanel train={train} onSelect={() => undefined} />);
  expect(page).toContain("Alvia");
  expect(page).toContain("Train 00606");
  expect(page).toContain("background-color:#000000;color:#fff");
  expect(page).not.toContain("url(example)");
});

test("old recordings retain their train number and bright badges use dark text", () => {
  const [train] = exampleFleet(1).trains;
  const old = renderToStaticMarkup(<TrainPanel train={train} onSelect={() => undefined} />);
  expect(old).toContain("Train 00001");
  const bright = { ...train, line: "R1", productColor: "#de7500" };
  const page = renderToStaticMarkup(<TrainPanel train={bright} onSelect={() => undefined} />);
  expect(page).toContain("background-color:#de7500;color:#000");
});

test.each([true, false])("the follow toggle exposes its current state (%s)", (active) => {
  const [train] = exampleFleet(1).trains;
  const page = renderToStaticMarkup(
    <TrainPanel
      train={train}
      follow={{ active, toggle: () => undefined }}
      onSelect={() => undefined}
    />,
  );
  expect(page).toContain('aria-label="Follow train"');
  expect(page).toContain('aria-pressed="' + active + '"');
  expect(page).toContain(active ? 'title="Stop following"' : 'title="Follow train"');
});
