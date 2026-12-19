"""Collect a fresh private run and publish ONLY a local candidate summary.

Example cron on a PRIVATE persistent machine:
  0 4 * * * cd /path/to/cwcompetitor && python scripts/refresh_candidate.py --private-db /private/reviews.sqlite --candidate-dir /private/candidates

A fresh run never replaces the checked-in pilot or serves raw reviews.
"""
import argparse, datetime as dt, json, os, pathlib, sys
ROOT=pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
from quality_intel.ingest import ingest
from quality_intel.analyze import analyze

def atomic_write(path,data):
    temp=path.with_suffix(".tmp")
    temp.write_text(json.dumps(data,ensure_ascii=False,indent=2))
    os.replace(temp,path)

def refresh(db,out,pages=4,workers=4):
    apps=json.loads((ROOT/"apps.json").read_text())
    db.parent.mkdir(parents=True,exist_ok=True)
    out.mkdir(parents=True,exist_ok=True)
    rid=ingest(db,apps,["us","gb"],pages,workers)
    snap=analyze(db,apps,rid)
    assert snap["stats"]["pages"]==2*len(apps)*pages
    healthy=snap["stats"]["ok"]==snap["stats"]["pages"] and snap["stats"]["listing_snapshots"]==2*len(apps) and all(m["coverage"]["prefix_pages"]==pages and not m["coverage"]["hole"] for g in snap["groups"] if g["country"]!="all" for m in g["members"])
    # Quarantine incomplete candidates; never promote automatically.
    path=out/f"{rid}.{'candidate' if healthy else 'quarantine'}.json"
    atomic_write(path,snap)
    line={"run_id":rid,"collected_at":snap["run"]["started_at"],"healthy":healthy,
          "observations":snap["stats"]["observations"],"page_fetches":snap["stats"]["ok"],
          "groups":[{"name":g["name"],"country":g["country"],"gap":g["gap"],"window_start":g["window_start"],"window_end":g["window_end"],"n":next(m["matched"]["n"] for m in g["members"] if m["codeway"])} for g in snap["groups"]]}
    with (out/"runs.jsonl").open("a") as f:f.write(json.dumps(line)+"\n")
    return path,healthy

if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("--private-db",type=pathlib.Path,required=True)
    p.add_argument("--candidate-dir",type=pathlib.Path,required=True)
    p.add_argument("--pages",type=int,choices=range(1,11),default=4)
    p.add_argument("--workers",type=int,choices=range(1,9),default=4)
    a=p.parse_args()
    path,healthy=refresh(a.private_db,a.candidate_dir,a.pages,a.workers)
    print("Candidate:",path,"healthy:",healthy)
    if not healthy:raise SystemExit(2)
