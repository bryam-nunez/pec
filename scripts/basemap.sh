#!/bin/sh
set -eu

case "${1:-}" in
  estimate|download) ;;
  *) echo "Usage: sh scripts/basemap.sh estimate|download" >&2; exit 1 ;;
esac

mkdir -p maps
work=$(mktemp -d maps/.extract-XXXXXX)
trap 'rm -rf "$work"' EXIT

# Daily builds expire. Resolve the latest published snapshot unless pinned.
build=${BUILD:-}
if [ -z "$build" ]; then
  curl -fsSL https://build-metadata.protomaps.dev/builds.json -o "$work/builds.json"
  build=$(jq -er 'map(.key) | max' "$work/builds.json")
fi
source_url="https://build.protomaps.com/$build"
echo "Source: $source_url"

# Use the 15 mainland regions. Geofabrik lists the Canary Islands separately.
curl -fsSL https://download.geofabrik.de/index-v1.json -o "$work/index.json"
jq -ec '
  [.features[] | select(.properties.parent == "spain")
    | select(.properties.id | IN("ceuta", "melilla", "islas-baleares", "canary-islands") | not)]
  | select(length == 15 and all(.geometry.type == "MultiPolygon"))
  | {type:"MultiPolygon", coordinates:[.[].geometry.coordinates[]]}
' "$work/index.json" > "$work/region.geojson"

# Keep the Atlantic and neighbouring countries visible on wide screens.
# Split at zoom 8 so the two inputs to merge never share a tile.
overview="$work/overview.pmtiles"
detail="$work/detail.pmtiles"
archive="$work/spain.pmtiles"
mode=$1
extract() {
  if [ "$mode" = estimate ]; then
    pmtiles extract "$source_url" "$@" --dry-run
  else
    pmtiles extract "$source_url" "$@"
  fi
}

extract "$overview" --bbox=-32,20,16,52 --maxzoom=8
extract "$detail" --region="$work/region.geojson" --minzoom=9
if [ "$mode" = download ]; then
  pmtiles merge "$overview" "$detail" "$archive"
  pmtiles verify "$archive"
  mv "$archive" maps/spain.pmtiles
fi
