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

# Geofabrik lists the Canary Islands separately from mainland Spain and the Balearics.
curl -fsSL https://download.geofabrik.de/index-v1.json -o "$work/index.json"
jq -ec '
  [.features[] | select(.properties.id == "spain" or .properties.id == "canary-islands")]
  | select(length == 2 and all(.geometry.type == "MultiPolygon"))
  | {type:"MultiPolygon", coordinates:[.[].geometry.coordinates[]]}
' "$work/index.json" > "$work/region.geojson"

archive="$work/spain.pmtiles"
if [ "$1" = estimate ]; then
  pmtiles extract "$source_url" "$archive" --region="$work/region.geojson" --dry-run
else
  pmtiles extract "$source_url" "$archive" --region="$work/region.geojson"
  pmtiles verify "$archive"
  mv "$archive" maps/spain.pmtiles
fi
