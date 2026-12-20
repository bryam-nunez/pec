"""Compile daily stop indexes from local Renfe GTFS archives, offline."""
import argparse
import csv
import io
import json
import math
import re
from collections import defaultdict
from datetime import date, datetime, timedelta
from pathlib import Path
from zipfile import ZipFile
from zoneinfo import ZoneInfo


def rows(feed, table):
    with feed.open(table + ".txt") as raw:
        reader = csv.reader(io.TextIOWrapper(raw, encoding="utf-8-sig", newline=""))
        header = [field.strip() for field in next(reader)]
        for row in reader:
            if row:
                yield dict(zip(header, (value.strip() for value in row), strict=True))


def service_dates(feed, days):
    active = defaultdict(set)
    weekdays = "monday tuesday wednesday thursday friday saturday sunday".split()
    dates = {day.strftime("%Y%m%d"): day for day in days}
    if "calendar.txt" in feed.namelist():
        for row in rows(feed, "calendar"):
            for key, day in dates.items():
                if row["start_date"] <= key <= row["end_date"] and row[weekdays[day.weekday()]] == "1":
                    active[row["service_id"]].add(day)
    if "calendar_dates.txt" in feed.namelist():
        for row in rows(feed, "calendar_dates"):
            if row["date"] in dates:
                service = active[row["service_id"]]
                change = {"1": service.add, "2": service.discard}[row["exception_type"]]
                change(dates[row["date"]])
    return active


def rail_trips(feed, kind, services):
    """Exclude non-rail routes and same-day blocks containing a non-rail leg."""
    rail = {r["route_id"] for r in rows(feed, "routes") if r["route_type"] == "2"}
    blocked = defaultdict(set)
    trips = {}
    for row in rows(feed, "trips"):
        days = services.get(row["service_id"])
        if not days:
            continue
        block = row.get("block_id")
        if row["route_id"] not in rail:
            if block:
                blocked[block].update(days)
            continue
        identifier = row["trip_id"] if kind == "commuter" else row["trip_short_name"]
        if identifier:
            if row["trip_id"] in trips:
                raise ValueError("Duplicate GTFS trip ID")
            trips[row["trip_id"]] = (kind + ":" + identifier, days, block)
    return {
        trip: (key, days - blocked.get(block, set()))
        for trip, (key, days, block) in trips.items()
    }


def add_shapes(feed, indexes):
    """Keep one ordered line per commuter shape, shared by its rail trips."""
    if "shapes.txt" not in feed.namelist():
        return
    vertices = defaultdict(list)
    for row in rows(feed, "shapes"):
        vertices[row["shape_id"]].append((
            int(row["shape_pt_sequence"]), float(row["shape_pt_lon"]), float(row["shape_pt_lat"])
        ))
    shapes = {}
    for key, points in vertices.items():
        line = [[x, y] for _, x, y in sorted(points)]
        if len({n for n, _, _ in points}) == len(points) and valid_line(line):
            shapes[key] = line
    by_trip = {}
    routes = defaultdict(set)
    labels = {row["route_id"]: row.get("route_short_name") or row["route_id"]
              for row in rows(feed, "routes") if row["route_type"] == "2"}
    for row in rows(feed, "trips"):
        shape = row.get("shape_id")
        by_trip["commuter:" + row["trip_id"]] = shape
        if row["route_id"] in labels and shape in shapes:
            routes[row["route_id"]].add(shape)
    for index in indexes.values():
        ids = {key: by_trip[key] for key in index["trips"] if by_trip.get(key) in shapes}
        # GTFS-RT refers to route IDs. A line label alone is ambiguous across cities.
        available = set(ids.values())
        index["noticeRoutes"] = {
            route: {"label": labels[route], "shapes": sorted(keys & available)}
            for route, keys in routes.items() if keys & available
        }
        index["shapeIds"] = ids
        index["shapes"] = {key: shapes[key] for key in sorted(set(ids.values()))}


def valid_line(line):
    return len(line) >= 2 and all(-180 <= x <= 180 and -90 <= y <= 90 for x, y in line)


def clock(row, field, restriction):
    value = row.get(field, "")
    if row.get(restriction) == "1" or not re.fullmatch(r"\d{1,2}:[0-5]\d:[0-5]\d", value):
        return ""
    return value[:-3].zfill(5)  # GTFS hours can exceed 23 on overnight trips.


def add_feed(feed, kind, indexes):
    services = service_dates(feed, indexes)
    stations = {r["stop_id"]: r["stop_name"] for r in rows(feed, "stops")}
    coordinates = {
        row["stop_id"]: [float(row["stop_lon"]), float(row["stop_lat"])]
        for row in rows(feed, "stops") if row.get("stop_lon") and row.get("stop_lat")
    }
    trips = rail_trips(feed, kind, services)

    calls = defaultdict(list)
    for row in rows(feed, "stop_times"):
        if row["trip_id"] in trips:
            calls[row["trip_id"]].append((int(row["stop_sequence"]), row["stop_id"],
                                          clock(row, "arrival_time", "drop_off_type"),
                                          clock(row, "departure_time", "pickup_type")))

    skipped = 0
    for trip, (key, days) in trips.items():
        ordered = sorted(calls[trip])
        if len(ordered) < 2 or len({call[0] for call in ordered}) != len(ordered):
            skipped += 1
            continue
        codes = [call[1] for call in ordered]
        if any(code not in stations for code in codes):
            skipped += 1
            continue
        for day in days:
            index = indexes[day]
            index["trips"][key].append(codes)
            times = [[arrival, departure] for _, _, arrival, departure in ordered]
            index.setdefault("times", {}).setdefault(key, []).append(times)
            for code in codes:
                index["stations"][code] = stations[code] or code
                if code in coordinates and all(map(math.isfinite, coordinates[code])):
                    index.setdefault("coordinates", {}).setdefault(code, coordinates[code])

    if kind == "commuter":
        add_shapes(feed, indexes)
    print(kind, skipped, "trips skipped for missing or ambiguous stops")


def build(commuter, other, start, days, output):
    indexes = {}
    for offset in range(days):
        day = start + timedelta(days=offset)
        indexes[day] = {"railOnly": True, "date": day.isoformat(), "stations": {}, "trips": defaultdict(list)}
    for path, kind in [(commuter, "commuter"), (other, "long_distance")]:
        with ZipFile(path) as feed:
            add_feed(feed, kind, indexes)
    output.mkdir(parents=True, exist_ok=True)
    for day, index in indexes.items():
        path = output / f"{day}.json"
        pending = path.with_suffix(".partial")
        pending.write_text(json.dumps(index, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        pending.replace(path)
        print(path, sum(map(len, index["trips"].values())), "trips")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("commuter", type=Path)
    parser.add_argument("other", type=Path)
    parser.add_argument("--start", type=date.fromisoformat, default=datetime.now(ZoneInfo("Europe/Madrid")).date())
    parser.add_argument("--days", type=int, default=7, choices=range(1, 32))
    parser.add_argument("--output", type=Path, default=Path("timetables"))
    build(**vars(parser.parse_args()))
