"""Extract a public derivative from a private review database.

Usage: python scripts/sanitize_snapshot.py PRIVATE_DB OUT_DB
Only classification flags, review date/rating/version, lineage, and the short,
manually reviewed evidence excerpts used by the dashboard are retained.
The full review text and original review IDs are not exported.
"""
import argparse
import gzip
import hashlib
import json
import pathlib
import sqlite3
import sys
import tempfile

ROOT=pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
from quality_intel.analyze import themes, snippet
from quality_intel.ingest import SCHEMA

def anonymize(app_id,storefront,review_id):
    return hashlib.sha256(f"{app_id}/{storefront}/{review_id}".encode()).hexdigest()[:20]

def make_public(src_path,out_path):
    apps={a["id"]:a for a in json.loads((ROOT/"apps.json").read_text())}
    src=sqlite3.connect(src_path);src.row_factory=sqlite3.Row
    # Evidence is deliberately limited to the manually checked pilot excerpts.
    snap=json.loads((ROOT/"dist/analysis.json").read_text())
    evidence={(m["id"],g["country"],r["review_id"]):r["snippet"]
              for g in snap["groups"] for m in g["members"]
              for cat in m["evidence"] for r in cat["reviews"]}
    out=sqlite3.connect(out_path)
    out.executescript(SCHEMA)
    out.execute("ALTER TABLE review_observations ADD COLUMN theme_flags TEXT")
    out.execute("ALTER TABLE review_observations ADD COLUMN evidence_excerpt TEXT")
    for table in ("runs","listing_snapshot","fetch_log"):
        records=src.execute(f'SELECT * FROM {table}').fetchall()
        if records:
            out.executemany(f'INSERT INTO {table} VALUES ({",".join("?" for _ in records[0])})',map(tuple,records))
    for raw in src.execute("SELECT * FROM review_observations ORDER BY run_id,app_id,storefront,updated_at,review_id"):
        r=dict(raw); key=(r["app_id"],r["storefront"],r["review_id"])
        flags=themes(r,apps[r["app_id"]]["vertical"]) if r["rating"]<=2 else []
        # Redact all full text and hash review IDs. Keep only the reviewed excerpt if it appears in the UI.
        excerpt=evidence.get(key,"")
        out.execute("INSERT INTO review_observations VALUES (?,?,?,?,?,?,?,?,?,?,?,?)",(
            r["run_id"],r["app_id"],r["storefront"],anonymize(*key),r["updated_at"],r["rating"],r["version"],"","",r["source_url"],json.dumps(flags,ensure_ascii=False),excerpt))
    out.commit();out.execute("VACUUM");out.close();src.close()

if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("private_db",type=pathlib.Path)
    p.add_argument("public_db",type=pathlib.Path)
    a=p.parse_args()
    if a.public_db.exists(): raise SystemExit("Output already exists; choose a fresh path")
    make_public(a.private_db,a.public_db)
