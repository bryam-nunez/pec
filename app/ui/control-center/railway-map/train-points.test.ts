import { expect, test } from "vite-plus/test";
import type { TrainPosition } from "@/app/interfaces/fleet";
import { selectGroup } from "../train-selection";
import { trainPoints } from "./train-points";

const updatedAt = "2026-12-16T22:53:47.100Z";
const train: TrainPosition = {
  id: "ld-17113",
  trainCode: "17113",
  longitude: -4.5857377,
  latitude: 40.64007,
  observedAt: "2026-12-16T22:53:36.000Z",
  fixSource: "gps",
  delayMinutes: 11,
};

test("uses longitude first and keeps the train ID when it moves", () => {
  const first = trainPoints({ updatedAt, trains: [train] });
  const moved = { ...train, longitude: -4.591029, latitude: 40.63991 };
  const next = trainPoints({ updatedAt: "2026-12-16T22:54:07.099Z", trains: [moved] });

  expect(first.features[0].geometry.coordinates).toEqual([-4.5857377, 40.64007]);
  expect(next.features).toEqual([
    {
      type: "Feature",
      properties: { id: train.id },
      geometry: { type: "Point", coordinates: [-4.591029, 40.63991] },
    },
  ]);
});

test("keeps both IDs when coordinates and display codes coincide", () => {
  const other = { ...train, id: "other" };
  const points = trainPoints({ updatedAt, trains: [train, other] });
  expect(points.features.map((point) => point.properties.id)).toEqual([train.id, other.id]);
});

test("clears every point for both waiting and empty snapshots", () => {
  const empty = { type: "FeatureCollection", features: [] };
  expect(trainPoints(null)).toEqual(empty);
  expect(trainPoints({ updatedAt, trains: [] })).toEqual(empty);
});

test("highlights the whole group until one train is selected by ID", () => {
  const other = { ...train, id: "other" };
  const fleet = { updatedAt, trains: [train, other] };
  const group = selectGroup([train.id, other.id]);
  const focused = { ...group, activeId: other.id };
  const both = trainPoints(fleet, group);
  const one = trainPoints(fleet, focused);
  expect(both.features.map((point) => point.properties.selected)).toEqual([1, 1]);
  expect(one.features.map((point) => point.properties.selected)).toEqual([undefined, 1]);
});
