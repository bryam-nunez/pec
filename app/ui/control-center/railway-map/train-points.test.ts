import { createHeadingTracker } from "./train-heading";
import { expect, test } from "vite-plus/test";
import type { TrainPosition } from "@/app/interfaces/fleet";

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
      properties: { id: train.id, band: 2 },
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

test("highlights only the chosen train at a shared position", () => {
  const other = { ...train, id: "other" };
  const fleet = { updatedAt, trains: [train, other] };
  const one = trainPoints(fleet, other.id);
  expect(one.features.map((point) => point.properties.selected)).toEqual([undefined, 1]);
});

test("uses the next stop until movement establishes a direction, keeping north and delay band zero", () => {
  const track = createHeadingTracker();
  const start = { ...train, longitude: 0, latitude: 40, nextStationCode: "east", delayMinutes: 0 };
  const stations = [{ code: "east", name: "East", point: [1, 40] as const }];
  expect(track([start], []).size).toBe(0);
  expect(track([start], stations).get(train.id)).toBeCloseTo(90);
  const moved = { ...start, latitude: 40.01, observedAt: "2026-12-16T22:53:55Z" };
  expect(track([moved], stations).get(train.id)).toBeCloseTo(0);
  const headings = track([moved], stations);
  const points = trainPoints({ updatedAt, trains: [moved] }, train.id, headings);
  expect(points.features[0].properties).toEqual({ id: train.id, band: 0, heading: 0, selected: 1 });
});

test("avoids guessing from jitter, stale fixes, missing trains or a stop at the current position", () => {
  const track = createHeadingTracker();
  const start = { ...train, nextStationCode: "here" };
  const stations = [
    { code: "here", name: "Here", point: [train.longitude, train.latitude] as const },
  ];
  expect(track([start], stations).size).toBe(0);
  expect(
    track(
      [{ ...start, longitude: start.longitude + 0.00001, observedAt: "2026-12-16T22:53:55Z" }],
      stations,
    ).size,
  ).toBe(0);
  const stale = { ...train, longitude: 0, observedAt: "2026-12-16T23:15:00Z" };
  expect(track([stale], []).size).toBe(0);
  track([], []);
  expect(track([{ ...train, observedAt: "2026-12-16T23:15:10Z" }], []).size).toBe(0);
});

test("13087 at Calañas points toward El Tamujoso without extending past Jabugo", () => {
  const trainAtStop = {
    ...train,
    id: "ld-13087",
    type: "long_distance",
    trainCode: "13087",
    originCode: "43019",
    nextStationCode: "42015",
    destinationCode: "42008",
    longitude: -6.875841,
    latitude: 37.652007,
    observedAt: "2026-12-20T10:00:00Z",
  } as const;
  const stations = [
    { code: "42015", name: "Calañas", point: [-6.875841, 37.652007] as const },
    { code: "42013", name: "El Tamujoso", point: [-6.900554, 37.720339] as const },
  ];
  const route = [
    "43019",
    "42020",
    "42015",
    "42013",
    "42012",
    "42009",
    "42008",
    "42006",
    "42005",
    "40100",
  ];
  const schedule = { date: "2026-12-20", trips: { "long_distance:13087": [route] } };
  const track = createHeadingTracker();
  const angle = track([trainAtStop], stations, schedule).get(trainAtStop.id);
  expect(angle).toBeGreaterThan(340);
  expect(angle).toBeLessThan(350);
  expect(track([trainAtStop], stations, { ...schedule, date: "2026-12-19" }).size).toBe(0);
  expect(track([{ ...trainAtStop, destinationCode: "42015" }], stations, schedule).size).toBe(0);
  expect(
    track([trainAtStop], stations, {
      ...schedule,
      trips: { "long_distance:13087": [route, route.slice(0, 5)] },
    }).size,
  ).toBe(0);
});
