import { expect, test } from "vite-plus/test";
import { formatDelay, summarizeDelays } from "./train-preview";

test("counts the two late trains at the shared Madrid position", () => {
  expect(summarizeDelays([0, 7, 1])).toEqual({ total: 3, late: 2, worstDelay: 7 });
});

test.each([
  { delays: [0, 0], late: 0, worstDelay: 0 },
  { delays: [-5, -2], late: 0, worstDelay: 0 },
  { delays: [null, 0], late: 0, worstDelay: 0 },
  { delays: [null, 12, -3, 12], late: 2, worstDelay: 12 },
  { delays: [null, null], late: null, worstDelay: null },
])(
  "summarizes $delays without treating missing reports as late",
  ({ delays, late, worstDelay }) => {
    expect(summarizeDelays(delays)).toEqual({ total: delays.length, late, worstDelay });
  },
);

test.each([
  [7, "7 min late"],
  [0, "On time"],
  [-2, "2 min early"],
  [null, "Unknown"],
] as const)("formats an individual delay of %s minutes", (delay, label) => {
  expect(formatDelay(delay)).toBe(label);
});

test("Spanish train previews distinguish early, on time, late and unreported delays", () => {
  expect([-3, 0, 12, null].map((minutes) => formatDelay(minutes, "es"))).toEqual([
    "3 min de adelanto",
    "En hora",
    "12 min de retraso",
    "Sin datos",
  ]);
});
