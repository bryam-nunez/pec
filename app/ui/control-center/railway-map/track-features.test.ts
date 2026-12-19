import { expect, test } from "vite-plus/test";
import { trackFeatures } from "./track-features";

const first = [
  [1, 40],
  [2, 40],
] as const;
const second = [
  [3, 41],
  [4, 41],
] as const;

test("only the missing link between rail sections is estimated", () => {
  const { features } = trackFeatures({
    source: "provider",
    partial: true,
    sections: [first, second],
  });
  expect(features.map((f) => [f.properties.estimated, f.geometry.coordinates])).toEqual([
    [false, first],
    [true, [first[1], second[0]]],
    [false, second],
  ]);
});

test("never extend a missing end or connect coincident endpoints", () => {
  for (const sections of [[first], [first, [first[1], second[1]]]]) {
    const { features } = trackFeatures({ source: "provider", partial: true, sections });
    expect(features.map((f) => f.geometry.coordinates)).toEqual(sections);
  }
  expect(trackFeatures(null).features).toEqual([]);
});
