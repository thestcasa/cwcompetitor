"""Append-only dated listing observations and conservative monitoring.

The newest reading of each app/store/country/UTC day wins. Compare like
with like, never pool storefront totals or interpret no reading as zero.
"""
import argparse, datetime as dt, json, statistics, pathlib
from .ingest import ROOT

def from_pilot(pilot):
    rows=[]
    for group in pilot['groups']:
        if group['country']=='all':continue
        for m in group['members']:
            l=m.get('listing')
            if l and l.get('rating') is not None:
                rows.append(dict(app=m['name'],country=group['country'],platform='ios',rating=l['rating'],rating_count=l['rating_count'],fetched_at=l['fetched_at'],codeway=m['codeway'],url=l['url']))
    return rows

def from_expansion(exp):
    return [dict(app=r['app'],country=r['country'],platform=r['platform'],rating=r['rating'],rating_count=r['rating_count'],fetched_at=r['fetched_at'],codeway=r['codeway'],url=r['url']) for r in exp['cells'] if r['status']=='ok' and r.get('rating') is not None and r.get('fetched_at')]

def detect(rows):
    if len(rows)<8:return {'status':'insufficient_history','days':len(rows),'minimum_days':8}
    # Require six prior readings in last seven calendar days plus the latest.
    end=dt.date.fromisoformat(rows[-1]['day']);prior=[r for r in rows[:-1] if 1<=(end-dt.date.fromisoformat(r['day'])).days<=7]
    if len(prior)<6:return {'status':'insufficient_recent_coverage','days':len(rows),'minimum_days':8}
    if not all(r.get('rating_count',0) is not None and r['rating_count']>=100 for r in prior+[rows[-1]]):return {'status':'insufficient_rating_count','days':len(rows),'minimum_days':8}
    base=statistics.median(r['rating'] for r in prior);mad=statistics.median(abs(r['rating']-base) for r in prior)
    delta=rows[-1]['rating']-base;threshold=max(.10,3*1.4826*mad)
    return {'status':'rating_shift' if abs(delta)>=threshold else 'no_shift','days':len(rows),'baseline':base,'delta':delta,'threshold':threshold,'minimum_days':8}

def build(rows):
    by={}
    for r in rows:
        day=r['fetched_at'][:10];key=(r['app'],r['country'],r['platform'],day)
        if key not in by or r['fetched_at']>by[key]['fetched_at']:by[key]=r|{'day':day}
    groups={}
    for (app,country,platform,day),r in sorted(by.items()):groups.setdefault((app,country,platform),[]).append(r)
    series=[]
    for (app,country,platform),obs in groups.items():
        obs.sort(key=lambda r:r['day']);series.append({'app':app,'country':country,'platform':platform,'codeway':obs[0]['codeway'],'observations':obs,'monitor':detect(obs),
            'first_last_delta':obs[-1]['rating']-obs[0]['rating'] if len(obs)>1 else None})
    return {'schema_version':1,'distinct_days':sorted({r['day'] for r in by.values()}),'series':series,'daily_observations':len(by),'matched_series':sum(len(s['observations'])>1 for s in series),'alert_count':sum(s['monitor']['status']=='rating_shift' for s in series),'policy':'8 distinct dates, >=6 prior readings in last 7 calendar days, >=100 listing ratings each; absolute shift >= max(0.10 stars, 3 scaled MAD). Descriptive watch signal, not statistically causal.'}

def main():
    p=argparse.ArgumentParser();p.add_argument('--pilot',type=pathlib.Path,default=ROOT/'dist/analysis.json');p.add_argument('--expansion',type=pathlib.Path,default=ROOT/'dist/expansion.json');p.add_argument('--previous',type=pathlib.Path,action='append',default=[]);p.add_argument('--candidate',type=pathlib.Path,action='append',default=[]);p.add_argument('--out',type=pathlib.Path,required=True);a=p.parse_args()
    rows=from_pilot(json.loads(a.pilot.read_text()))+from_expansion(json.loads(a.expansion.read_text()))
    for path in a.previous:
        if path.exists():rows.extend(r for s in json.loads(path.read_text())['series'] for r in s['observations'])
    for path in a.candidate:rows.extend(from_expansion(json.loads(path.read_text())))
    result=build(rows);a.out.parent.mkdir(parents=True,exist_ok=True);a.out.write_text(json.dumps(result,separators=(',',':'))+'\n');print(result['distinct_days'],result['daily_observations'],result['matched_series'],result['alert_count'])
if __name__=='__main__':main()
