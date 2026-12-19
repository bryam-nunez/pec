import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vite-plus/test";
import { exampleFleet } from "./example-fleet";
import { JourneyStops } from "./train-journey";
import { TrainPanel } from "./train-panel";
import { selectGroup } from "./train-selection";

test("a selected train replaces the group while the itinerary loads", () => {
  const [first, second] = exampleFleet(2).trains;
  const selection = { ...selectGroup([first.id, second.id]), activeId: first.id };
  const page = renderToStaticMarkup(
    <TrainPanel
      trains={[{ ...first, destinationName: "El Escorial", nextStationName: "Meco" }, second]}
      selection={selection}
      onSelect={() => undefined}
    />,
  );
  expect(page).toContain("Back to trains");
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
