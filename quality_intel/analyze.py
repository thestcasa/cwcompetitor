"""Conservative matched-window metrics and explainable theme heuristics."""
import argparse
import collections
import datetime as dt
import json
import math
import pathlib
import re
from statistics import NormalDist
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

def wilson(k,n,z=1.96):
    if not n:return None
    p=k/n;den=1+z*z/n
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

def combine_summaries(summaries):
    """Combine disjoint storefront observations, never listing aggregates."""
    n=sum(s["n"] for s in summaries)
    k=sum(s["negative"] for s in summaries)
    counts=collections.Counter()
    stars=collections.Counter()
    for s in summaries:
        counts.update(s["themes"])
        stars.update(s["stars"])
    return {"n":n,"negative":k,"rate":k/n if n else None,"ci":wilson(k,n),
            "mean":sum(s["n"]*(s["mean"] or 0) for s in summaries)/n if n else None,
            "themes":dict(counts),"unclassified":sum(s["unclassified"] for s in summaries),
            "stars":dict(stars)}

def pool_groups(groups):
    """Direct standardization against the target's observed storefront mix.

    Each storefront keeps its own contemporaneous matched window. A peer with
    a different storefront mix is evaluated at the target's fixed weights.
    Bounds combine simultaneous Bonferroni-adjusted Wilson intervals; these
    are descriptive, approximate, and do not account for review selection.
    """
    combined=[]
    for vertical in dict.fromkeys(g["vertical"] for g in groups):
        strata=[g for g in groups if g["vertical"]==vertical]
        if len(strata)<2:
            continue
        targets=[next(m for m in g["members"] if m["codeway"]) for g in strata]
        total=sum(m["matched"]["n"] for m in targets)
        weights={g["country"]:m["matched"]["n"]/total if total else 0 for g,m in zip(strata,targets)}
        z=NormalDist().inv_cdf(1-0.05/(2*len(strata)))
        members=[]
        for base in strata[0]["members"]:
            parts=[next(m for m in g["members"] if m["id"]==base["id"]) for g in strata]
            matched=combine_summaries([m["matched"] for m in parts])
            daily=collections.defaultdict(lambda:{"n":0,"negative":0})
            versions=collections.defaultdict(list)
            examples=collections.defaultdict(list)
            adjusted=None
            if total and all(m["matched"]["n"]>0 for m in parts):
                bounds=[wilson(m["matched"]["negative"],m["matched"]["n"],z) for m in parts]
                w=list(weights.values())
                adjusted={"rate":sum(a*m["matched"]["rate"] for a,m in zip(w,parts)),
                          "ci":[sum(a*b[i] for a,b in zip(w,bounds)) for i in (0,1)]}
            for g,m in zip(strata,parts):
                for d in m["daily"]:
                    for k in ("n","negative"):
                        daily[d["date"]][k]+=d[k]
                for v in m["versions"]:
                    versions[v["version"]].append(v)
                for item in m["evidence"]:
                    examples[item["theme"]].extend(r|{"country":g["country"]} for r in item["reviews"])
            members.append(base|{"listing":None,"coverage_start":None,"coverage_end":None,
                "fetch_complete":all(m["fetch_complete"] for m in parts),"matched":matched,
                "full":combine_summaries([m["full"] for m in parts]),"adjusted":adjusted,
                "daily":[{"date":d,**v} for d,v in sorted(daily.items())],
                "versions":sorted([{"version":v,**combine_summaries(rr)} for v,rr in versions.items()],key=lambda x:-x["n"]),
                "evidence":[{"theme":theme,"matched_count":count,"reviews":examples[theme]}
                            for theme,count in sorted(matched["themes"].items(),key=lambda x:-x[1])],
                "markets":[{"country":g["country"],**{k:m[k] for k in ("matched","full","listing","coverage_start","coverage_end","fetch_complete")}}
                           for g,m in zip(strata,parts)]})
        target=next(m for m in members if m["codeway"])
        sufficient=bool(total and all(g["window_start"] for g in strata) and
                        all(m["matched"]["n"]>=20 and m["adjusted"] is not None and m["fetch_complete"] for m in members))
        peers=[m for m in members if not m["codeway"]]
        peer_mean=sum(m["adjusted"]["rate"] for m in peers)/len(peers) if sufficient else None
        sparse=any(m["matched"]["n"]<20 for g in strata for m in g["members"])
        combined.append({"vertical":vertical,"country":"all","name":target["name"],
            "window_start":None,"window_end":strata[0]["window_end"],
            "market_windows":[{"country":g["country"],"start":g["window_start"],"end":g["window_end"],"weight":weights[g["country"]]} for g in strata],
            "sparse":sparse,"sufficient":sufficient,"peer_mean":peer_mean,
            "gap":target["adjusted"]["rate"]-peer_mean if sufficient else None,"members":members})
    return combined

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
    groups.extend(pool_groups(groups))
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
