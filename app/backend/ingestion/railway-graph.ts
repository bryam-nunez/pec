import type { Coordinate } from "../../interfaces/rail-path.ts";
import { align, distance } from "./railway-alignment.ts";

type Vertex = { point: Coordinate; edges: Set<Vertex> };
export type Connect = (
  from: Coordinate,
  to: Coordinate,
  via: readonly Coordinate[],
) => Coordinate[] | undefined;

// Only shared vertices are junctions. Crossing lines can be on different levels.
export function railwayGraph(lines: readonly (readonly Coordinate[])[]): Connect {
  const vertices = new Map<string, Vertex>();
  function vertex(point: Coordinate): Vertex {
    const key = point.join(",");
    const existing = vertices.get(key);
    if (existing) return existing;
    const node: Vertex = { point, edges: new Set() };
    vertices.set(key, node);
    return node;
  }
  for (const line of lines) {
    let previous: Vertex | undefined;
    for (const point of line) {
      const current = vertex(point);
      if (previous && current !== previous) {
        previous.edges.add(current);
        current.edges.add(previous);
      }
      previous = current;
    }
  }
  // A latitude band spans about 111 m. An 80 m search needs at most three bands.
  const bands = Map.groupBy(vertices.values(), (node) => Math.floor(node.point[1] * 1000));
  return (from, to, via) => uniquePath(bands, from, to, via);
}

function anchors(bands: Map<number, Vertex[]>, point: Coordinate): Vertex[] {
  const nearby: Vertex[] = [];
  const band = Math.floor(point[1] * 1000);
  for (const key of [band - 1, band, band + 1]) {
    for (const node of bands.get(key) ?? []) {
      if (distance(point, node.point) <= 80) nearby.push(node);
    }
  }
  nearby.sort((a, b) => distance(point, a.point) - distance(point, b.point));
  const first = nearby.at(0);
  if (!first) return [];
  // A station can split the overview line into two nearby dead ends.
  return nearby.filter(
    (node) =>
      distance(point, node.point) <= distance(point, first.point) + 1 ||
      (first.edges.size === 1 && node.edges.size === 1 && distance(first.point, node.point) <= 20),
  );
}

// Count simple paths within a detour budget. Incomplete searches cannot prove uniqueness.
function uniquePath(
  bands: Map<number, Vertex[]>,
  from: Coordinate,
  to: Coordinate,
  via: readonly Coordinate[],
): Coordinate[] | undefined {
  const starts = anchors(bands, from);
  const ends = anchors(bands, to);
  if (!starts.length || !ends.length) return undefined;
  const limit = Math.min(50000, distance(from, to) * 2.5);
  const seen = new Set<Vertex>();
  const matches: Coordinate[][] = [];
  let budget = 10000;
  function visit(node: Vertex, travelled: number): void {
    if (seen.has(node) || matches.length > 1) return;
    if (--budget < 0 || travelled + distance(node.point, to) > limit) return;
    if (seen.size >= 512) {
      budget = -1;
      return;
    }
    seen.add(node);
    if (ends.includes(node)) {
      const line = Array.from(seen, (v) => v.point);
      if (line.length > 1 && align(line, via)) matches.push(line);
    } else {
      for (const next of node.edges) visit(next, travelled + distance(node.point, next.point));
    }
    seen.delete(node);
  }
  for (const start of starts) visit(start, distance(from, start.point));
  if (budget < 0 || matches.length !== 1) return undefined;
  const [path] = matches;
  if (distance(from, path[0]) > 0) path.unshift(from);
  if (distance(path[path.length - 1], to) > 0) path.push(to);
  return path;
}
