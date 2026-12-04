import tempfile
import unittest
from datetime import datetime
from pathlib import Path
from unittest.mock import patch
from pipeline import verify as v


class LateObservations(unittest.TestCase):
    def test_late_fields_score_once(self):
        with tempfile.TemporaryDirectory() as tmp, patch.object(v, 'OUT', tmp):
            now = datetime.now(v.UTC).replace(minute=0, second=0, microsecond=0)
            t = now - 8*v.H
            pid = "ksc-inland"
            day = v.empty_day(t)
            point = day["points"][pid]
            point["t"][t.hour] = 82
            target = Path(tmp, "pending", "sample.json.gz")
            v.save(str(target), {"issue": t.isoformat(), "lead_h": 0, "sources":
                {"demo": {pid: {"t": [80], "pp": [0.25], "lt": [0.1]}}}}, gz=True)
            def score():
                v.save(v.day_path(t), day)
                return v.score()
            self.assertEqual(score(), 1)
            point["pr"][t.hour] = 0
            self.assertEqual(score(), 1)
            point["cg10"][t.hour] = 2
            self.assertEqual(score(), 1)
            self.assertEqual(score(), 0)
            stat = v.load(Path(tmp, 'stats', t.strftime('%Y%m%d')+'.json').as_posix(), {})['s']
            self.assertAlmostEqual(stat[pid+'|lt|0-6h|demo'][1], .81)
            self.assertAlmostEqual(stat[pid+'|pp|0-6h|demo'][1], .0625)

    def test_archived_cape_cases(self):
        import json
        fixtures = Path(__file__).with_name('archive-cases.json')
        for case in json.loads(fixtures.read_text()):
            with self.subTest(label=case["label"]):
                path = Path("docs/data/verif/obs", case["day"] + ".json")
                point = json.loads(path.read_text())["points"][case["point"]]
                events = v.obs_events(point, case["hour"])
                for field, expected in case["expected"].items():
                    self.assertEqual(events[field], expected)
