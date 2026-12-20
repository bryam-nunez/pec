import type { Coordinate } from "../../../../interfaces/rail-path.ts";
import { align, distance, position } from "./railway-alignment.ts";
import {
  attach,
  indexEdge,
  nearTrack,
  type Bands,
  type Projection,
  type Vertex,
} from "./railway-anchors.ts";
import { corridor } from "./railway-corridor.ts";
import {
  canContinue,
  followsDirection,
  joinPenalty,
  type Neighbours,
} from "./railway-direction.ts";

export type Layer = "overview" | "detail";
// An ambiguous result has distinct near ties. An exhausted search cannot rank safely.
export type Connection = Coordinate[] | "ambiguous" | "exhausted" | undefined;
type Connect = (
  from: Coordinate,
  to: Coordinate,
  via: readonly Coordinate[],
  neighbours?: Neighbours,
) => Connection;

export type RailwayGraph = {
  connect: Connect;
  nearTrack: (point: Coordinate) => boolean;
};

// Only shared vertices are junctions. Crossing lines can be on different levels.
export function railwayGraph(
  lines: readonly (readonly Coordinate[])[],
  layer: Layer = "overview",
): RailwayGraph {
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
  return {
    nearTrack: (point): boolean => nearTrack(bands, point),
    connect: (from, to, via, neighbours): Connection => {
      const gap = { from, to, via, neighbours };
      const match = rankedConnection(bands, layer, gap);
      if (match !== undefined || layer === "overview") return match;
      return rankedConnection(bands, "nearby", gap);
    },
  };
}

type Gap = {
  from: Coordinate;
  to: Coordinate;
  via: readonly Coordinate[];
  neighbours?: Neighbours;
};

function eligible(line: Coordinate[], { via, neighbours }: Gap): boolean {
  return line.length > 1 && !!align(line, via) && followsDirection(line, via, neighbours);
}

// Each eligible path has already passed the ordered-stop and direction checks.
function penalty(line: Coordinate[], gap: Gap): number {
  const anchors = align(line, gap.via);
  if (!anchors) return Infinity;
  const misses = anchors.reduce(
    (sum, { at, point }) => sum + distance(position(line, at), point),
    0,
  );
  return (
    misses +
    distance(gap.from, line[0]) +
    distance(line[line.length - 1], gap.to) +
    joinPenalty(line, gap.neighbours)
  );
}

// Count simple paths within a detour budget. Incomplete searches may miss a better candidate.
function rankedConnection(bands: Bands, mode: Projection, gap: Gap): Connection {
  const { from, to } = gap;
  const { starts, ends, adjacent } = attach(bands, from, to, mode);
  if (!starts.size || !ends.size) return undefined;
  const limit = distance(from, to) * 2.5;
  const seen = new Set<Vertex>();
  const matches: Coordinate[][] = [];
  let budget = 10000;
  const exhausted = (): boolean => budget < 0 || matches.length > 32;
  function visit(node: Vertex, travelled: number, previous?: Coordinate): void {
    if (seen.has(node) || exhausted()) return;
    if (--budget < 0 || travelled + distance(node.point, to) > limit) return;
    if (seen.size >= 512) {
      budget = -1;
      return;
    }
    seen.add(node);
    if (ends.has(node)) {
      const line = Array.from(seen, (v) => v.point);
      if (eligible(line, gap)) matches.push(line);
    } else {
      for (const next of adjacent(node)) {
        if (canContinue(previous, node.point, next.point, gap.via))
          visit(next, travelled + distance(node.point, next.point), node.point);
      }
    }
    seen.delete(node);
  }
  for (const start of starts) visit(start, distance(from, start.point));
  if (exhausted()) return "exhausted";
  if (!matches.length) return undefined;
  const path = corridor(matches, (line) => penalty(line, gap));
  if (!path) return "ambiguous";
  if (distance(from, path[0]) > 0) path.unshift(from);
  if (distance(path[path.length - 1], to) > 0) path.push(to);
  return path;
}
