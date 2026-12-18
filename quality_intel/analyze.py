"""Conservative matched-window metrics and explainable theme heuristics."""
import argparse
import collections
import datetime as dt
import json
import math
import pathlib
import re
from .ingest import ROOT, connect

# Multiple themes may match one review. These are keyword signals, not inferred causes.
COMMON={
    "Billing / subscription":r"\b(subscriptions?|subscrib(?:e|ed|er|ers|ing)|cancel(?:led|ed|ling|ing|lation)?|refund(?:s|ed)?|charg(?:e|ed|ing|es)|billing|paywall|payments?|price|pricing|expensive|money|trial|weekly|yearly|annual|pay|paid|purchase|not free|free trial|rip.off)\b",
    "Technical reliability":r"\b(crash(?:es|ed|ing)?|freez(?:e|es|ing)|frozen|bugs?|glitch|errors?|not working|doesn.t work|never (?:once )?worked|stopped working|black screen|won.t load|failed|failure|loading|stuck|slow|lag)\b",
    "Usability / access":r"\b(sign.?in|log.?in|account|restore|permission|access|interface|confusing|navigation|onboarding|hard to use|can.t use|unable to use|difficult to use|locked out|daily limit|usage limit|reached your limit|limited to|quota)\b",
    "Privacy / trust":r"\b(privacy|personal data|data collection|permission|unauthorized|security|delete my account|delete my data|misleading)\b",
}
VERTICAL={
 "Language learning":{
    "Tutor / speech quality":r"\b(pronunciat(?:ion|e)|grammar|incorrect|wrong answer|correction|correct(?:ed|ing) me|speech recognition|recogniz(?:e|es|ing)|microphone|voice|accent|audio|silent|silence|recording|doesn.t listen|language level|translation|repetitive|feedback)\b",
 },
 "AI photography":{
    "Image output quality":r"\b(look(?:s)? like|doesn.t look|not me|face|facial|identity|expression|distort(?:ed|ion)?|unnatural|unrealistic|blurry|quality|generation|generated|generates|wrong image|reference photos|models? wrong)\b",
 },
 "Storage utilities":{
    "Cleaning effectiveness":r"\b(duplicates?|similar photos|free up space|storage recovered|compression|compress|delete(?:d|s)?|deletion|recover|missing photos|lost photos|scan|false positive|manual(?:ly)?)\b",
 }
}

def themes(review, vertical):
    if review.get("theme_flags") is not None:
        return json.loads(review["theme_flags"])
    text=(review["title"]+" "+review["body"]).replace("’","'")
    patterns=COMMON|VERTICAL[vertical]
    matches=[name for name,pattern in patterns.items() if re.search(pattern,text,re.I)]
    if re.search(r"[$£€]\s*\d",text) and "Billing / subscription" not in matches:
        matches.append("Billing / subscription")
    return matches

def wilson(k,n):
    if not n:return None
    z=1.96;p=k/n;den=1+z*z/n
    center=(p+z*z/(2*n))/den
    margin=z*math.sqrt(p*(1-p)/n+z*z/(4*n*n))/den
    return [max(0,center-margin), min(1,center+margin)]

def summarize(rows, vertical):
    negative=[r for r in rows if r["rating"]<=2]
    n=len(rows); k=len(negative)
    counts=collections.Counter()
    for review in negative:
        counts.update(themes(review,vertical))
    return {"n":n,"negative":k,"rate":k/n if n else None,"ci":wilson(k,n),
            "mean":sum(r["rating"] for r in rows)/n if n else None,
            "themes":dict(counts),"unclassified":sum(not themes(r,vertical) for r in negative),
            "stars":{str(star):sum(r["rating"]==star for r in rows) for star in range(1,6)}}

def date(row):return dt.date.fromisoformat(row["updated_at"][:10])

def snippet(row):
    # Short, bounded excerpts only. No reviewer identity stored or surfaced.
    words=row["body"].split()
    return {"review_id":row["review_id"],"date":str(date(row)),"rating":row["rating"],
          "version":row["version"],"snippet":row.get("evidence_excerpt") or (" ".join(words[:20])+("…" if len(words)>20 else "")),
          "url":row["source_url"]}

def analyze(db, apps, run_id=None):
    con=connect(db)
    if run_id is None:
        run=con.execute("SELECT * FROM runs WHERE finished_at IS NOT NULL ORDER BY started_at DESC LIMIT 1").fetchone()
    else:
        run=con.execute("SELECT * FROM runs WHERE run_id=? AND finished_at IS NOT NULL",(run_id,)).fetchone()
    if not run:raise ValueError("No complete ingestion run found")
    run=dict(run); rid=run["run_id"]; end=dt.date.fromisoformat(run["started_at"][:10])-dt.timedelta(days=1)
    groups=[]
    countries=run["storefronts"].split(",")
    for country in countries:
        for vertical in dict.fromkeys(a["vertical"] for a in apps):
            selected=[a for a in apps if a["vertical"]==vertical]
            records={}
            for a in selected:
                rows=[dict(r) for r in con.execute("SELECT * FROM review_observations WHERE run_id=? AND app_id=? AND storefront=? AND updated_at<? ORDER BY updated_at DESC",
                    (rid,a["id"],country,str(end+dt.timedelta(days=1))))]
                records[a["id"]]=rows
            # Exclude first (possibly partially truncated) date for each feed.
            all_have=all(records[a["id"]] for a in selected)
            start=max([end-dt.timedelta(days=29)]+[min(date(r) for r in records[a["id"]])+dt.timedelta(days=1) for a in selected if records[a["id"]]]) if all_have else None
            complete_logs={}
            for a in selected:
                logs=con.execute("SELECT status,record_count FROM fetch_log WHERE run_id=? AND app_id=? AND storefront=?",(rid,a["id"],country)).fetchall()
                complete_logs[a["id"]]=(len(logs)==run["pages"] and all(r["status"]=="ok" for r in logs))
            valid_window=bool(start and start<=end and all(complete_logs.values()))
            members=[]
            for a in selected:
                rows=records[a["id"]]
                listing=con.execute("SELECT * FROM listing_snapshot WHERE run_id=? AND app_id=? AND storefront=?",(rid,a["id"],country)).fetchone()
                aligned=[r for r in rows if start<=date(r)<=end] if valid_window else []
                metric=summarize(aligned,vertical)
                recent=[r for r in rows if date(r)>=end-dt.timedelta(days=29)]
                versions=collections.defaultdict(list)
                for r in recent:
                    if r["version"]: versions[r["version"]].append(r)
                version_stats=[{"version":v,**summarize(rr,vertical)} for v,rr in versions.items()]
                version_stats.sort(key=lambda item:-item["n"])
                full=summarize(rows,vertical)
                days=collections.defaultdict(list)
                for r in aligned: days[str(date(r))].append(r)
                daily=[{"date":day,"n":len(rr),"negative":sum(r["rating"]<=2 for r in rr)} for day,rr in sorted(days.items())]
                members.append(a|{"listing":dict(listing) if listing else None,"coverage_start":str(min(map(date,rows))) if rows else None,
                      "coverage_end":str(max(map(date,rows))) if rows else None,"fetch_complete":complete_logs[a["id"]],
                      "matched":metric,"full":full,"daily":daily,"versions":version_stats,"evidence":[{
                          "theme":theme,"matched_count":metric["themes"].get(theme,0),
                          "reviews":[snippet(r) for r in aligned if r["rating"]<=2 and theme in themes(r,vertical)][:2]
                      } for theme,_ in sorted(metric["themes"].items(),key=lambda x:-x[1])]})
            target=next(a for a in members if a["codeway"])
            peers=[a for a in members if not a["codeway"]]
            sufficient=valid_window and all(a["matched"]["n"]>=20 for a in members)
            peer_rate=sum(a["matched"]["rate"] for a in peers)/len(peers) if sufficient else None
            groups.append({"vertical":vertical,"country":country,"name":target["name"],"window_start":str(start) if valid_window else None,
                           "window_end":str(end),"sufficient":sufficient,"peer_mean":peer_rate,
                           "gap":target["matched"]["rate"]-peer_rate if sufficient else None,"members":members})
    stats=dict(con.execute("""SELECT COUNT(*) AS pages,SUM(status='ok') AS ok,SUM(record_count) AS returned FROM fetch_log WHERE run_id=?""",(rid,)).fetchone())
    stats["observations"]=con.execute("SELECT COUNT(*) FROM review_observations WHERE run_id=?",(rid,)).fetchone()[0]
    stats["listing_snapshots"]=con.execute("SELECT COUNT(*) FROM listing_snapshot WHERE run_id=?",(rid,)).fetchone()[0]
    con.close()
    return {"run":run,"stats":stats,"groups":groups}

if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("--db",type=pathlib.Path,default=ROOT/"data/reviews.sqlite")
    p.add_argument("--run-id")
    p.add_argument("--out",type=pathlib.Path,default=ROOT/"dist/analysis.json")
    args=p.parse_args()
    out=analyze(args.db,json.loads((ROOT/"apps.json").read_text()),args.run_id)
    args.out.parent.mkdir(parents=True,exist_ok=True)
    args.out.write_text(json.dumps(out,indent=2,ensure_ascii=False))
    print(json.dumps(out["stats"],indent=2))
    for g in out["groups"]:
        print(g["name"],g["country"],g["window_start"],g["window_end"],"n",[a["matched"]["n"] for a in g["members"]],"gap",g["gap"])
