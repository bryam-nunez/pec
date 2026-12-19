import type { Coordinate } from "../../interfaces/rail-path.ts";
import { align, distance } from "./railway-alignment.ts";
import { attach, indexEdge, type Bands, type Vertex } from "./railway-anchors.ts";
import { corridor } from "./railway-corridor.ts";

export type Connect = (
  from: Coordinate,
  to: Coordinate,
  via: readonly Coordinate[],
) => Coordinate[] | undefined;

// Only shared vertices are junctions. Crossing lines can be on different levels.
export function railwayGraph(lines: readonly (readonly Coordinate[])[]): Connect {
  const bands: Bands = new Map();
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
      if (previous && current !== previous && !previous.edges.has(current)) {
        indexEdge(bands, [previous, current]);
        previous.edges.add(current);
        current.edges.add(previous);
      }
      previous = current;
    }
  }
  return (from, to, via) => uniqueCorridor(bands, from, to, via);
}

// Count simple paths within a detour budget. Incomplete searches cannot prove uniqueness.
function uniqueCorridor(
  bands: Bands,
  from: Coordinate,
  to: Coordinate,
  via: readonly Coordinate[],
): Coordinate[] | undefined {
  const { starts, ends, adjacent } = attach(bands, from, to);
  if (!starts.size || !ends.size) return undefined;
  const limit = distance(from, to) * 2.5;
  const seen = new Set<Vertex>();
  const matches: Coordinate[][] = [];
  let budget = 10000;
  const exhausted = (): boolean => budget < 0 || matches.length > 32;
  function visit(node: Vertex, travelled: number): void {
    if (seen.has(node) || exhausted()) return;
    if (--budget < 0 || travelled + distance(node.point, to) > limit) return;
    if (seen.size >= 512) {
      budget = -1;
      return;
    }
    seen.add(node);
    if (ends.has(node)) {
      const line = Array.from(seen, (v) => v.point);
      if (line.length > 1 && align(line, via)) matches.push(line);
    } else {
      for (const next of adjacent(node)) visit(next, travelled + distance(node.point, next.point));
    }
    seen.delete(node);
  }
  for (const start of starts) visit(start, distance(from, start.point));
  if (exhausted()) return undefined;
  const path = corridor(matches);
  if (!path) return undefined;
  if (distance(from, path[0]) > 0) path.unshift(from);
  if (distance(path[path.length - 1], to) > 0) path.push(to);
  return path;
}
