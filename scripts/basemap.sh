#!/bin/sh
set -eu

fail() { echo "$*" >&2; exit 1; }

lock=scripts/basemap.lock.json
boundary=scripts/mainland.geojson
mode=${1:-}
case "$mode" in
  estimate|download|verify|update) ;;
  *) fail "Usage: sh scripts/basemap.sh estimate|download|verify|update" ;;
esac

# Verify the regional archive and all extracted railway layers before publishing.
digest() {
  result=$(sha256sum < "$1") || return 1
  echo "${result%% *}"
}
check() {
  expected=$(jq -er "$1" "$lock")
  [ "$(digest "$2")" = "$expected" ] || fail "SHA-256 mismatch: $2"
}
verify_maps() {
  check .sha256.basemap "$1/spain.pmtiles"
  check .sha256.railways "$1/railways.geojson"
  check .sha256.railwaysDetail "$1/railways-detail.geojson"
  check .sha256.railwaysNarrow "$1/railways-narrow.geojson"
  check .sha256.railwaysFine "$1/railways-fine.geojson"
  echo "All map files match $lock"
}

build=$(jq -er .protomaps.build "$lock")
if [ "$mode" != update ]; then
  [ "${BUILD:-$build}" = "$build" ] || fail "Use update to change the locked build."
  check .sha256.boundary "$boundary"
fi
if [ "$mode" = verify ]; then
  verify_maps "${2:-maps}"
  exit 0
fi

version=$(jq -er .pmtilesVersion "$lock")
case "$(pmtiles version)" in
  "pmtiles $version,"*) ;;
  *) fail "Install pmtiles $version to reproduce this archive." ;;
esac

mkdir -p maps
work=$(mktemp -d maps/.extract-XXXXXX)
trap 'rm -rf "$work"' EXIT

if [ "$mode" = update ]; then
  build=${BUILD:?Set BUILD=YYYYMMDD.pmtiles to select the new snapshot}
  curl -fsSL https://build-metadata.protomaps.dev/builds.json -o "$work/builds.json"
  jq -e --arg key "$build" '.[] | select(.key == $key and .b3sum) |
    {build: .key, version: .version, blake3: .b3sum}' "$work/builds.json" > "$work/source.json"

  curl -fsSL "$(jq -er .boundarySource "$lock")" -o "$work/index.json"
  boundary="$work/mainland.geojson"
  jq -ec '
    [.features[] | select(.properties.parent == "spain")
      | select(.properties.id | IN("ceuta", "melilla", "islas-baleares", "canary-islands") | not)]
    | select(length == 15 and all(.geometry.type == "MultiPolygon"))
    | {type:"MultiPolygon", coordinates:[.[].geometry.coordinates[]]}
  ' "$work/index.json" > "$work/raw.geojson"
  vp fmt --stdin-filepath scripts/mainland.geojson < "$work/raw.geojson" > "$boundary"
fi

source_url="https://build.protomaps.com/$build"
echo "Source: $source_url"
bbox=$(jq -er .overviewBounds "$lock")
split=$(jq -er .overviewMaxZoom "$lock")
extract() {
  if [ "$mode" = estimate ]; then
    pmtiles extract "$source_url" "$@" --dry-run
  else
    pmtiles extract "$source_url" "$@"
  fi
}

# Wider coverage at low zooms prevents blank edges on wide screens.
extract "$work/overview.pmtiles" --bbox="$bbox" --maxzoom="$split"
extract "$work/detail.pmtiles" --region="$boundary" --minzoom="$((split + 1))"
[ "$mode" != estimate ] || exit 0

archive="$work/spain.pmtiles"
pmtiles merge "$work/overview.pmtiles" "$work/detail.pmtiles" "$archive"
pmtiles verify "$archive"
vp node scripts/railways.ts "$archive" "$work/railways.geojson" "$work/railways-detail.geojson" "$work/railways-narrow.geojson" "$work/railways-fine.geojson"

if [ "$mode" = update ]; then
  boundary_hash=$(digest "$boundary")
  archive_hash=$(digest "$archive")
  rail_hash=$(digest "$work/railways.geojson")
  detail_hash=$(digest "$work/railways-detail.geojson")
  narrow_hash=$(digest "$work/railways-narrow.geojson")
  fine_hash=$(digest "$work/railways-fine.geojson")
  jq --slurpfile source "$work/source.json" --arg boundary "$boundary_hash" \
    --arg basemap "$archive_hash" --arg railways "$rail_hash" --arg detail "$detail_hash" --arg narrow "$narrow_hash" --arg fine "$fine_hash" \
    '.protomaps = $source[0] | .sha256 = {boundary: $boundary, basemap: $basemap, railways: $railways, railwaysDetail: $detail, railwaysNarrow: $narrow, railwaysFine: $fine}' \
    "$lock" > "$work/lock.json"
  mv "$boundary" scripts/mainland.geojson
  mv "$work/lock.json" "$lock"
else
  verify_maps "$work"
fi
mv "$archive" maps/spain.pmtiles
mv "$work/railways.geojson" maps/railways.geojson
mv "$work/railways-detail.geojson" maps/railways-detail.geojson
mv "$work/railways-narrow.geojson" maps/railways-narrow.geojson
mv "$work/railways-fine.geojson" maps/railways-fine.geojson
