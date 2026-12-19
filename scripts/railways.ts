import { openAsBlob } from "node:fs";
import { rename, writeFile } from "node:fs/promises";
import { VectorTile } from "@mapbox/vector-tile";
import { clipPolyline, type Point } from "lineclip";
import Pbf from "pbf";
import { FileSource, PMTiles } from "pmtiles";

const zoom = 11;
const tileCount = 2 ** zoom;

type Tile = { x: number; y: number; extent: number };

// Convert local tile coordinates to longitude and latitude at metre precision.
function toDegrees([x, y]: Point, tile: Tile): Point {
  const u = (tile.x + Math.round(x) / tile.extent) / tileCount;
  const v = (tile.y + Math.round(y) / tile.extent) / tileCount;
  const lat = (Math.atan(Math.sinh(Math.PI * (1 - 2 * v))) * 180) / Math.PI;
  return [Number((360 * u - 180).toFixed(5)), Number(lat.toFixed(5))];
}

// Trimming each tile's buffer can leave a rounding gap at a shared edge.
// Align crossings within half a pixel at zoom 11, only on that edge.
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

function readTracks(data: ArrayBuffer, x: number, y: number, overview: Overview): void {
  const layers = new VectorTile(new Pbf(new Uint8Array(data))).layers;
  if (!Object.hasOwn(layers, "roads")) return;
  const { roads } = layers;
  const tile = { x, y, extent: roads.extent };
  for (let index = 0; index < roads.length; index++) {
    const feature = roads.feature(index);
    const { kind, kind_detail } = feature.properties;
    if (
      feature.type !== 2 ||
      kind !== "rail" ||
      kind_detail !== "rail" ||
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

async function generate(archive: string, output: string): Promise<void> {
  const file = new File([await openAsBlob(archive)], archive);
  const source = new PMTiles(new FileSource(file));
  const overview = new Overview();
  // XYZ tiles covering mainland Spain at zoom 11, including the coastal tiles.
  for (let x = 970; x <= 1043; x++) {
    for (let y = 745; y <= 806; y++) {
      const tile = await source.getZxy(zoom, x, y);
      if (tile) readTracks(tile.data, x, y, overview);
    }
  }
  const coordinates = overview.lines;
  if (!coordinates.length) throw new Error("No zoom 11 railway lines found in " + archive);
  const json = JSON.stringify({ type: "MultiLineString", coordinates });
  await writeFile(output + ".tmp", json);
  await rename(output + ".tmp", output);
  console.log(`Wrote ${coordinates.length} railway lines to ${output} (${json.length} bytes)`);
}

if (import.meta.main) {
  await generate(
    process.argv[2] ?? "maps/spain.pmtiles",
    process.argv[3] ?? "maps/railways.geojson",
  );
}
