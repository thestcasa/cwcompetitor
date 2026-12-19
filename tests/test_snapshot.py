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
        self.assertEqual(len(self.groups),9)
        self.assertEqual(len({m["id"] for g in self.groups.values() for m in g["members"]}),12)
        con.close()

    def test_benchmark_gating(self):
        for g in self.groups.values():
            self.assertEqual(g["sufficient"],all(m["matched"]["n"]>=20 and m["fetch_complete"] and (g["country"]!="all" or m["adjusted"] is not None) for m in g["members"]))
            if not g["sufficient"]:
                self.assertIsNone(g["gap"])
                self.assertIsNone(g["peer_mean"])
            else:
                peer_rates=[m["adjusted" if g["country"]=="all" else "matched"]["rate"] for m in g["members"] if not m["codeway"]]
                self.assertAlmostEqual(g["peer_mean"],sum(peer_rates)/len(peer_rates))

    def test_key_findings(self):
        self.assertFalse(self.groups["Learna","us"]["sufficient"])
        self.assertFalse(self.groups["Retake","gb"]["sufficient"])
        self.assertAlmostEqual(self.groups["Retake","us"]["gap"],-.2190462829351718)
        uk=self.groups["Cleanup","gb"]
        us=self.groups["Cleanup","us"]
        self.assertAlmostEqual(uk["gap"],.31203890006706914)
        self.assertAlmostEqual(us["gap"],.02243909685086154)
        self.assertEqual(uk["members"][0]["matched"]["themes"]["Billing / subscription"],29)

    def test_overall_standardization(self):
        for name in ("Learna","Retake","Cleanup"):
            g=self.groups[name,"all"]
            weights={w["country"]:w["weight"] for w in g["market_windows"]}
            self.assertAlmostEqual(sum(weights.values()),1)
            t=next(m for m in g["members"] if m["codeway"])
            self.assertAlmostEqual(t["adjusted"]["rate"],t["matched"]["rate"])
            for m in g["members"]:
                original=[next(x for x in self.groups[name,c]["members"] if x["id"]==m["id"]) for c in ("us","gb")]
                self.assertEqual(m["matched"]["n"],sum(x["matched"]["n"] for x in original))
                self.assertEqual(m["matched"]["negative"],sum(x["matched"]["negative"] for x in original))
                self.assertAlmostEqual(m["adjusted"]["rate"],sum(weights[c]*x["matched"]["rate"] for c,x in zip(("us","gb"),original)))
                self.assertIsNone(m["listing"])
                self.assertTrue(m["adjusted"]["ci"][0]<=m["adjusted"]["rate"]<=m["adjusted"]["ci"][1])
                self.assertTrue(all(r["country"] in weights for item in m["evidence"] for r in item["reviews"]))
            for w in g["market_windows"]:
                self.assertEqual(w["start"],self.groups[name,w["country"]]["window_start"])
        self.assertFalse(self.groups["Learna","all"]["sufficient"])
        self.assertTrue(self.groups["Retake","all"]["sparse"])
        self.assertFalse(self.groups["Cleanup","all"]["sparse"])
        self.assertAlmostEqual(self.groups["Retake","all"]["gap"],-.22532339994461215)
        self.assertAlmostEqual(self.groups["Cleanup","all"]["gap"],.11220434950828384)

    def test_friction_and_sensitivity(self):
        for g in self.groups.values():
            for m in g["members"]:
                for label,x in m["friction"].items():
                    self.assertEqual(x["count"],m["matched"]["themes"].get(label,0))
                    self.assertLessEqual(x["count"],m["matched"]["negative"])
                    if g["country"]!="all" and m["matched"]["n"]:
                        self.assertAlmostEqual(x["rate"],x["count"]/m["matched"]["n"])
            if g["sufficient"]:
                low,high=g["diagnostics"]["gap_bounds"]
                self.assertLessEqual(low,g["gap"]);self.assertGreaterEqual(high,g["gap"])
                self.assertEqual(len(g["diagnostics"]["leave_one_out"]),3)
            else:
                self.assertIsNone(g["diagnostics"])
        cleanup=self.groups["Cleanup","all"]["common_window"]
        self.assertEqual(cleanup["start"],"2026-12-12")
        uk=next(x for x in cleanup["markets"] if x["country"]=="gb")
        self.assertEqual(uk["target_n"],10)
        self.assertFalse(uk["sufficient"])

    def test_public_excerpt_labels_are_complete(self):
        con=sqlite3.connect(ROOT/"data/reviews.sqlite")
        self.assertEqual(con.execute("select count(*) from review_observations where title!='' or body!=''").fetchone()[0],0)
        con.close()
        for g in self.groups.values():
            for m in g["members"]:
                for cat in m["evidence"]:
                    for r in cat["reviews"]:
                        self.assertTrue(r["snippet"])
                        self.assertIn(cat["theme"],r["theme_flags"])

    def test_audit_summary(self):
        a=self.snapshot["classification_audit"]
        self.assertEqual(a["sets"]["held_out"]["n"],34)
        self.assertEqual(a["sets"]["held_out"]["metrics"]["v2"]["tp"],12)
        self.assertNotIn("records",a["sets"]["held_out"])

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
