import { openAsBlob } from "node:fs";
import { rename, writeFile } from "node:fs/promises";
import { VectorTile } from "@mapbox/vector-tile";
import { clipPolyline, type Point } from "lineclip";
import Pbf from "pbf";
import { FileSource, PMTiles } from "pmtiles";

type Tile = { x: number; y: number; extent: number; zoom: number };

// Convert local tile coordinates to longitude and latitude at metre precision.
function toDegrees([x, y]: Point, tile: Tile): Point {
  const tileCount = 2 ** tile.zoom;
  const u = (tile.x + Math.round(x) / tile.extent) / tileCount;
  const v = (tile.y + Math.round(y) / tile.extent) / tileCount;
  const lat = (Math.atan(Math.sinh(Math.PI * (1 - 2 * v))) * 180) / Math.PI;
  return [Number((360 * u - 180).toFixed(5)), Number(lat.toFixed(5))];
}

// Trimming each tile's buffer can leave a rounding gap at a shared edge.
// Align crossings within half a pixel at the source zoom, only on that edge.
export class Overview {
  readonly lines: Point[][] = [];
  private readonly crossings = new Map<string, number[]>();
  private readonly segments = new Set<string>();

  private snap(edge: string, value: number, extent: number): number {
    const positions = this.crossings.get(edge) ?? [];
    const match = positions.find((other) => Math.abs(other - value) <= extent / 1024);
    if (match !== undefined) return match;
    positions.push(value);
    this.crossings.set(edge, positions);
    return value;
  }

  private project([x, y]: Point, tile: Tile): Point {
    const { extent } = tile;
    if (x === 0 || x === extent) {
      y = this.snap(`x:${tile.x + x / extent}:${tile.y}`, y, extent);
    } else if (y === 0 || y === extent) {
      x = this.snap(`y:${tile.y + y / extent}:${tile.x}`, x, extent);
    }
    return toDegrees([x, y], tile);
  }

  add(points: Point[], tile: Tile): void {
    for (const part of clipPolyline(points, [0, 0, tile.extent, tile.extent])) {
      this.append(part.map((point) => this.project(point, tile)));
    }
  }

  private append(points: Point[]): void {
    let line: Point[] = [];
    let previous = points[0];
    for (const point of points.slice(1)) {
      if (String(previous) === String(point)) continue;
      const key = [String(previous), String(point)].sort().join("|");
      if (this.segments.has(key)) {
        // Resume at the next new segment without connecting unrelated points.
        line = [];
      } else {
        this.segments.add(key);
        if (!line.length) {
          line.push(previous);
          this.lines.push(line);
        }
        line.push(point);
      }
      previous = point;
    }
  }
}

function readTracks(
  data: ArrayBuffer,
  location: Omit<Tile, "extent">,
  overview: Overview,
  track: "rail" | "narrow_gauge",
): void {
  const layers = new VectorTile(new Pbf(new Uint8Array(data))).layers;
  if (!Object.hasOwn(layers, "roads")) return;
  const { roads } = layers;
  const tile = { ...location, extent: roads.extent };
  for (let index = 0; index < roads.length; index++) {
    const feature = roads.feature(index);
    const { kind, kind_detail } = feature.properties;
    if (
      feature.type !== 2 ||
      kind !== "rail" ||
      kind_detail !== track ||
      Object.hasOwn(feature.properties, "service")
    )
      continue;
    for (const line of feature.loadGeometry()) {
      overview.add(
        line.map((p): Point => [p.x, p.y]),
        tile,
      );
    }
  }
}

async function generate(archive: string, output: string, zoom: 11 | 13 | 14): Promise<Point[][]> {
  const file = new File([await openAsBlob(archive)], archive);
  const source = new PMTiles(new FileSource(file));
  const overview = new Overview();
  // Northern narrow gauge appears at zoom 14. Keep it separate from mainline junctions.
  const scale = 2 ** (zoom - 11);
  const [west, east, north, south] =
    zoom === 14 ? [7782, 8101, 5960, 6060] : [970 * scale, 1044 * scale, 745 * scale, 807 * scale];
  for (let x = west; x < east; x++) {
    for (let y = north; y < south; y++) {
      const tile = await source.getZxy(zoom, x, y);
      if (tile)
        readTracks(tile.data, { x, y, zoom }, overview, zoom === 14 ? "narrow_gauge" : "rail");
    }
  }
  await saveLines(overview.lines, output, zoom);
  return overview.lines;
}

async function saveLines(coordinates: Point[][], output: string, zoom: number): Promise<void> {
  if (!coordinates.length) throw new Error(`No zoom ${zoom} railway lines found`);
  const json = JSON.stringify({ type: "MultiLineString", coordinates });
  await writeFile(output + ".tmp", json);
  await rename(output + ".tmp", output);
  console.log(`Wrote ${coordinates.length} railway lines to ${output} (${json.length} bytes)`);
}

// Zoom 13 already clips each track to its tile. Read its child tiles and
// one neighbouring tile on every side to retain connections at boundaries.
export function fineTiles(lines: Point[][]): number[] {
  const tiles = new Set<number>();
  for (const [lon, lat] of lines.flat()) {
    const x = Math.floor(((180 + lon) / 360) * 8192) * 2;
    const y = Math.floor((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) * 4096) * 2;
    for (let i = x - 1; i <= x + 2; i++)
      for (let j = y - 1; j <= y + 2; j++) tiles.add(i * 16384 + j);
  }
  return [...tiles].sort((a, b) => a - b);
}

async function generateFine(archive: string, lines: Point[][], output: string): Promise<void> {
  const file = new File([await openAsBlob(archive)], archive);
  const source = new PMTiles(new FileSource(file));
  const fine = new Overview();
  for (const key of fineTiles(lines)) {
    const x = Math.floor(key / 16384);
    const y = key % 16384;
    const tile = await source.getZxy(14, x, y);
    if (tile) readTracks(tile.data, { x, y, zoom: 14 }, fine, "rail");
  }
  await saveLines(fine.lines, output, 14);
}

if (import.meta.main) {
  const archive = process.argv[2] ?? "maps/spain.pmtiles";
  await generate(archive, process.argv[3] ?? "maps/railways.geojson", 11);
  const detail = process.argv[4] ?? (process.argv[3] ? undefined : "maps/railways-detail.geojson");
  const fine = process.argv[6] ?? (process.argv[3] ? undefined : "maps/railways-fine.geojson");
  if (detail) {
    const lines = await generate(archive, detail, 13);
    if (fine) await generateFine(archive, lines, fine);
  }
  const narrow = process.argv[5] ?? (process.argv[3] ? undefined : "maps/railways-narrow.geojson");
  if (narrow) await generate(archive, narrow, 14);
}
