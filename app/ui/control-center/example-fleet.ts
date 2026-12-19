import type { FleetSnapshot } from "@/app/interfaces/fleet";

// Deterministic snapshots for the offline stories and rendering tests.
export function exampleFleet(count: number): FleetSnapshot {
  const updatedAt = "2026-12-16T22:53:47.100Z";
  const trains = Array.from({ length: count }, (_, index) => ({
    id: `example-${index}`,
    trainCode: String(index + 1).padStart(5, "0"),
    latitude: 40.64,
    longitude: -4.58 + index * 0.01,
    observedAt: updatedAt,
    fixSource: "synthetic",
    delayMinutes: null,
  }));
  return { updatedAt, trains };
}
