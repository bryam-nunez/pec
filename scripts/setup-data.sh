#!/bin/sh
set -eu
umask 022
mkdir -p maps timetables
if ! sh scripts/basemap.sh verify 2>/dev/null; then
  echo "Preparing the Spain map and railway layers. Allow 5 GB for extraction."
  sh scripts/basemap.sh download || {
    echo "Map setup failed. See docs/development.md for snapshot recovery." >&2
    exit 1
  }
fi

today=$(TZ=Europe/Madrid date +%F)
valid_index() {
  jq -e --arg day "$today" '.date == $day and .railOnly == true and
    (.stations | length > 0) and (.trips | length > 0)' "$1" >/dev/null
}
if [ -s "timetables/$today.json" ] && valid_index "timetables/$today.json"; then
  echo "Reusing Renfe timetables for $today."
  exit 0
fi

echo "Preparing seven days of Renfe timetables from $today."
work=$(mktemp -d timetables/.setup-XXXXXX)
trap 'rm -rf "$work"' EXIT
download() {
  curl -fsSL --retry 3 --connect-timeout 15 --max-time 180 "$1" -o "$2"
}
download https://ssl.renfe.com/ftransit/Fichero_CER_FOMENTO/fomento_transit.zip "$work/commuter.zip"
download https://ssl.renfe.com/gtransit/Fichero_AV_LD/google_transit.zip "$work/other.zip"
python3 scripts/timetables.py "$work/commuter.zip" "$work/other.zip" --start "$today" --output "$work"
valid_index "$work/$today.json" || { echo "No valid timetable for $today" >&2; exit 1; }
mv "$work"/*.json timetables/
