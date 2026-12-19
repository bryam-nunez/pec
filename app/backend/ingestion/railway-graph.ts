import type { Coordinate } from "../../interfaces/rail-path.ts";

type Vertex = { point: Coordinate; edges: Set<Vertex> };
export type Connect = (
  from: Coordinate,
  to: Coordinate,
  via: readonly Coordinate[],
) => Coordinate[] | undefined;

export function distance(a: Coordinate, b: Coordinate): number {
  const scale = Math.cos((a[1] * Math.PI) / 180);
  return 111195 * Math.hypot((a[0] - b[0]) * scale, a[1] - b[1]);
}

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
  return (from, to, via) => uniquePath(vertices, from, to, via);
}

function anchors(vertices: Map<string, Vertex>, point: Coordinate): Vertex[] {
  const nearby: Vertex[] = [];
  for (const node of vertices.values()) {
    if (Math.abs(node.point[1] - point[1]) < 0.001 && distance(point, node.point) <= 80)
      nearby.push(node);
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

function serves(line: Coordinate[], via: readonly Coordinate[]): boolean {
  let next = 0;
  for (const point of line) {
    if (next < via.length && distance(point, via[next]) <= 250) next++;
  }
  return next === via.length;
}

// Count simple paths within a detour budget. Incomplete searches cannot prove uniqueness.
function uniquePath(
  vertices: Map<string, Vertex>,
  from: Coordinate,
  to: Coordinate,
  via: readonly Coordinate[],
): Coordinate[] | undefined {
  const starts = anchors(vertices, from);
  const ends = anchors(vertices, to);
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
      if (line.length > 1 && serves(line, via)) matches.push(line);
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
