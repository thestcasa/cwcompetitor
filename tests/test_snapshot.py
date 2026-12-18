import json
import pathlib
import sqlite3
import unittest
from quality_intel.analyze import analyze, summarize

ROOT = pathlib.Path(__file__).resolve().parents[1]
PILOT = "dbcd75768024"

class SnapshotTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.snapshot = analyze(ROOT/"data/reviews.sqlite", json.loads((ROOT/"apps.json").read_text()), PILOT)
        cls.groups = {(g["name"],g["country"]):g for g in cls.snapshot["groups"]}

    def test_snapshot_matches_reproducible_output(self):
        actual = json.loads((ROOT/"dist/analysis.json").read_text())
        self.assertEqual(self.snapshot,actual)

    def test_data_integrity(self):
        con=sqlite3.connect(ROOT/"data/reviews.sqlite")
        self.assertEqual(con.execute("PRAGMA integrity_check").fetchone()[0],"ok")
        self.assertEqual(self.snapshot["stats"],dict(pages=96,ok=96,returned=4479,observations=4479,listing_snapshots=24))
        self.assertEqual(len(self.groups),6)
        self.assertEqual(len({m["id"] for g in self.groups.values() for m in g["members"]}),12)
        con.close()

    def test_benchmark_gating(self):
        for g in self.groups.values():
            self.assertEqual(g["sufficient"],all(m["matched"]["n"]>=20 and m["fetch_complete"] for m in g["members"]))
            if not g["sufficient"]:
                self.assertIsNone(g["gap"])
                self.assertIsNone(g["peer_mean"])
            else:
                peer_rates=[m["matched"]["rate"] for m in g["members"] if not m["codeway"]]
                self.assertAlmostEqual(g["peer_mean"],sum(peer_rates)/len(peer_rates))

    def test_key_findings(self):
        self.assertFalse(self.groups["Learna","us"]["sufficient"])
        self.assertFalse(self.groups["Retake","gb"]["sufficient"])
        self.assertAlmostEqual(self.groups["Retake","us"]["gap"],-.2190462829351718)
        uk=self.groups["Cleanup","gb"]
        us=self.groups["Cleanup","us"]
        self.assertAlmostEqual(uk["gap"],.31203890006706914)
        self.assertAlmostEqual(us["gap"],.02243909685086154)
        self.assertEqual(uk["members"][0]["matched"]["themes"]["Billing / subscription"],28)

    def test_consistent_counts_and_rates(self):
        for g in self.groups.values():
            for m in g["members"]:
                stats=m["matched"]
                self.assertEqual(sum(stats["stars"].values()),stats["n"])
                self.assertEqual(stats["stars"]["1"]+stats["stars"]["2"],stats["negative"])
                self.assertEqual(sum(d["n"] for d in m["daily"]),stats["n"])
                self.assertEqual(sum(d["negative"] for d in m["daily"]),stats["negative"])
                self.assertLessEqual(stats["negative"],stats["n"])
                if stats["n"]:
                    self.assertAlmostEqual(stats["rate"],stats["negative"]/stats["n"])
                    self.assertTrue(stats["ci"][0]<=stats["rate"]<=stats["ci"][1])

if __name__ == "__main__":
    unittest.main()
