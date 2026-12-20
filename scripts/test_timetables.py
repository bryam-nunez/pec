"""Small synthetic GTFS archives exercise the offline compiler."""
import json
import unittest
from datetime import date
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile

from timetables import build, clock


class TimetablesTest(unittest.TestCase):
    def test_times(self):
        self.assertEqual(clock({"time": "8:09:00"}, "time", "pickup"), "08:09")
        self.assertEqual(clock({"time": "25:10:00"}, "time", "pickup"), "25:10")
        self.assertEqual(clock({"time": "11:60:00"}, "time", "pickup"), "")
        self.assertEqual(clock({"time": "09:20:00", "pickup": "1"}, "time", "pickup"), "")

    def test_calendar_exceptions_padding_and_stop_order(self):
        with TemporaryDirectory() as folder:
            root = Path(folder)
            archive = root / "example.zip"
            with ZipFile(archive, "w") as feed:
                feed.writestr("calendar.txt",
                              "service_id,saturday,sunday,start_date,end_date\n"
                              "regular,1,1,20261219,20261220\n")
                feed.writestr("calendar_dates.txt",
                              "service_id,date,exception_type\n"
                              "regular,20261219,2\nextra,20261219,1\n")
                feed.writestr("routes.txt", "route_id,route_type\nrail,2\nbus,3\n")
                feed.writestr("trips.txt",
                              "service_id,trip_id,trip_short_name,route_id,block_id,shape_id\n"
                              "regular,normal,001,rail,through,\nextra,special,002  ,rail,,line\n"
                              "extra,incomplete,003,rail,,\nextra,mixed,004,rail,through,\n"
                              "extra,coach,005,bus,through,\nextra,busonly,006,bus,,line\n")
                feed.writestr("stop_times.txt",
                              "trip_id,stop_id,stop_sequence\n"
                              "normal,01,1\nnormal,02,2\n"
                              "special,02,10\nspecial,01,2\nincomplete,02,1\n"
                              "mixed,01,1\nmixed,02,2\ncoach,02,1\ncoach,03,2\n"
                              "busonly,01,1\nbusonly,02,2\n")
                feed.writestr("shapes.txt",
                              "shape_id,shape_pt_sequence,shape_pt_lon,shape_pt_lat\n"
                              "line,10,-3,41\nline,2,-4,40\n")
                feed.writestr("stops.txt", 'stop_id,stop_name,stop_lon,stop_lat\n01,"First, East",-4,40\n02,Last,-3,41\n03,Further,,\n')
            build(archive, archive, date(2026, 12, 19), 2, root)
            saturday = json.loads((root / "2026-12-19.json").read_text())
            sunday = json.loads((root / "2026-12-20.json").read_text())
            self.assertEqual(saturday["shapeIds"], {"commuter:special": "line"})
            self.assertEqual(saturday["noticeRoutes"], {"rail": {"label": "rail", "shapes": ["line"]}})
            self.assertEqual(saturday["shapes"]["line"], [[-4, 40], [-3, 41]])
            self.assertEqual(sunday["shapes"], {})
            self.assertEqual(saturday["coordinates"], {"01": [-4, 40], "02": [-3, 41]})
            self.assertTrue(saturday["railOnly"])
            self.assertEqual(saturday["stations"]["01"], "First, East")
            self.assertEqual(saturday["trips"], {
                "commuter:special": [["01", "02"]], "long_distance:002": [["01", "02"]]
            })
            self.assertEqual(set(sunday["trips"]), {"commuter:normal", "long_distance:001"})


if __name__ == "__main__":
    unittest.main()
