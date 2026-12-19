import type { Coordinate } from "../../interfaces/rail-path.ts";
import { distance, fraction, position } from "./railway-alignment.ts";

export type Vertex = { point: Coordinate; edges: Set<Vertex> };
type Edge = [Vertex, Vertex];
export type Bands = Map<number, Edge[]>;
type Snap = { edge: Edge; at: number; vertex: Vertex; metres: number };

// An edge can cross several latitude bands even when neither endpoint is nearby.
export function indexEdge(bands: Bands, edge: Edge): void {
  const a = Math.floor(edge[0].point[1] * 1000);
  const b = Math.floor(edge[1].point[1] * 1000);
  for (let i = Math.min(a, b); i <= Math.max(a, b); i++) {
    const band = bands.get(i);
    if (band) band.push(edge);
    else bands.set(i, [edge]);
  }
}

function project(edge: Edge, point: Coordinate): Snap {
  const [a, b] = edge;
  const at = fraction(a.point, b.point, point);
  const vertex =
    at === 0
      ? a
      : at === 1
        ? b
        : { point: position([a.point, b.point], at), edges: new Set<Vertex>() };
  return { edge, at, vertex, metres: distance(point, vertex.point) };
}

function acrossSplit(best: Snap, candidate: Snap): boolean {
  const target = candidate.vertex;
  if (target.edges.size !== 1 || best.edge.includes(target)) return false;
  return best.edge.some(
    (end) =>
      end.edges.size === 1 &&
      distance(end.point, best.vertex.point) <= 20 &&
      distance(end.point, target.point) <= 20,
  );
}

function anchors(bands: Bands, point: Coordinate): Snap[] {
  const band = Math.floor(point[1] * 1000);
  const nearby = new Set([band - 1, band, band + 1].flatMap((key) => bands.get(key) ?? []));
  const candidates = Array.from(nearby, (edge) => project(edge, point)).filter(
    (s) => s.metres <= 80,
  );
  const best = candidates.sort((a, b) => a.metres - b.metres).at(0);
  if (!best) return [];
  // Allow for uncertainty between parallel tracks and small station splits.
  const tolerance = Math.max(1, best.metres * 0.25);
  return candidates.filter((s) => s.metres <= best.metres + tolerance || acrossSplit(best, s));
}

export type Search = {
  starts: Set<Vertex>;
  ends: Set<Vertex>;
  adjacent: (v: Vertex) => Set<Vertex>;
};

export function attach(bands: Bands, from: Coordinate, to: Coordinate): Search {
  const starts = anchors(bands, from);
  const ends = anchors(bands, to);
  // Only replace the affected adjacency lists for this one search.
  const edges = new Map<Vertex, Set<Vertex>>();
  function neighbours(node: Vertex): Set<Vertex> {
    const local = edges.get(node) ?? new Set(node.edges);
    edges.set(node, local);
    return local;
  }
  const interior = [...starts, ...ends].filter((s) => s.at > 0 && s.at < 1);
  for (const [[a, b], cuts] of Map.groupBy(interior, (s) => s.edge)) {
    neighbours(a).delete(b);
    neighbours(b).delete(a);
    const chain = [a, ...cuts.sort((x, y) => x.at - y.at).map((s) => s.vertex), b];
    for (let i = 1; i < chain.length; i++) {
      neighbours(chain[i - 1]).add(chain[i]);
      neighbours(chain[i]).add(chain[i - 1]);
    }
  }
  return {
    starts: new Set(starts.map((s) => s.vertex)),
    ends: new Set(ends.map((s) => s.vertex)),
    adjacent: (v) => edges.get(v) ?? v.edges,
  };
}
