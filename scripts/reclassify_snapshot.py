"""Recompute public theme flags using the private source, preserving approved excerpts.
Never publish raw review text or original review identifiers.
"""
import argparse, json, sqlite3, pathlib, sys
ROOT=pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
from quality_intel.analyze import themes
from sanitize_snapshot import anonymize

def reclassify(private, public):
    apps={a["id"]:a for a in json.loads((ROOT/"apps.json").read_text())}
    src=sqlite3.connect(private); src.row_factory=sqlite3.Row
    out=sqlite3.connect(public)
    updates=[]
    for row in src.execute("SELECT * FROM review_observations"):
        r=dict(row)
        flags=themes(r,apps[r["app_id"]]["vertical"]) if r["rating"]<=2 else []
        updates.append((json.dumps(flags,ensure_ascii=False),r["run_id"],r["app_id"],r["storefront"],anonymize(r["app_id"],r["storefront"],r["review_id"])))
    with out:
        for u in updates:
            out.execute("UPDATE review_observations SET theme_flags=? WHERE run_id=? AND app_id=? AND storefront=? AND review_id=?",u)
        assert out.execute("SELECT count(*) FROM review_observations WHERE length(body)>0 OR length(title)>0").fetchone()[0]==0
    out.close();src.close()

if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("private",type=pathlib.Path);p.add_argument("public",type=pathlib.Path);a=p.parse_args()
    reclassify(a.private,a.public)
