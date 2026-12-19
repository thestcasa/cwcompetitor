"""Collect a candidate into a private DB; persist only sanitized release artifacts.

Persistent execution can reuse --private-db for idempotent review upserts.
Hosted CI uses a temporary DB and saves immutable derived per-run artifacts.
Neither path edits dist or deploys a candidate automatically.
"""
import argparse, datetime as dt, json, os, pathlib, sys
ROOT=pathlib.Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT))
from quality_intel.ingest import ingest
from quality_intel.play import collect, MARKETS
from quality_intel.expansion import make_archive, write_archive, summarize_archive

def refresh(db,out,pages=4,workers=4):
    apps=json.loads((ROOT/'apps.json').read_text());db.parent.mkdir(parents=True,exist_ok=True);out.mkdir(parents=True,exist_ok=True)
    rid=ingest(db,apps,list(MARKETS),pages,workers);play=collect(apps,list(MARKETS),workers)
    a=make_archive(db,play,apps);assert a['apple_run']['run_id']==rid
    s=summarize_archive(a);stats=s['stats']
    healthy=(stats['apple_http_ok']==stats['apple_pages']==len(MARKETS)*len(apps)*pages and stats['apple_empty_pages']==0 and stats['apple_coverage_holes']==0 and stats['apple_listing_count']==len(MARKETS)*len(apps) and all(r['status'] in {'ok','unmapped'} for r in play['rows']))
    status='candidate' if healthy else 'quarantine';dest=out/f'{rid}-{status}';dest.mkdir(exist_ok=False)
    write_archive(dest/'snapshot.json.gz',a);(dest/'analysis.json').write_text(json.dumps(s,ensure_ascii=False,separators=(',',':'))+'\n')
    manifest={'run_id':rid,'status':status,'collection_complete':healthy,'review_benchmarks_eligible':stats['eligible_benchmarks'],'stats':stats,'created_at':dt.datetime.now(dt.timezone.utc).isoformat(),'automatic_promotion':False}
    (dest/'manifest.json').write_text(json.dumps(manifest,indent=2));print(json.dumps(manifest));return manifest

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--private-db',required=True,type=pathlib.Path);p.add_argument('--candidate-dir',required=True,type=pathlib.Path);p.add_argument('--pages',type=int,default=4,choices=range(1,11));p.add_argument('--workers',type=int,default=4,choices=range(1,7));args=p.parse_args();refresh(args.private_db,args.candidate_dir,args.pages,args.workers)
