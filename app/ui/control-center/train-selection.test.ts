import { expect, test } from "vite-plus/test";
import { exampleFleet } from "./example-fleet";
import { selectedTrains } from "./train-selection";

const sample = exampleFleet(5);
const delays = [0, 7, 1, null, 11];
const fleet = {
  ...sample,
  trains: sample.trains.map((train, index) => ({ ...train, delayMinutes: delays[index] })),
};
const madrid = new Set(["example-0", "example-1", "example-2", "example-3"]);

test("lists the clicked group by delay, excluding Cádiz and putting unknowns last", () => {
  const rows = selectedTrains(fleet, madrid);
  expect(rows.map((train) => train.trainCode)).toEqual(["00002", "00003", "00001", "00004"]);
});

test("looks up the latest reports by ID even when two trains share a display code", () => {
  const first = { ...fleet.trains[0], delayMinutes: 12, latitude: 40.41 };
  const second = { ...fleet.trains[1], trainCode: first.trainCode };
  const next = { ...fleet, trains: [second, first] };
  expect(selectedTrains(next, madrid)).toEqual([first, second]);
  expect(selectedTrains(next, new Set([second.id]))).toEqual([second]);
});

test("clears the list when the fleet is empty or waiting", () => {
  expect(selectedTrains(exampleFleet(0), madrid)).toEqual([]);
  expect(selectedTrains(null, madrid)).toEqual([]);
});
