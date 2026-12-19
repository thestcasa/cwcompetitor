"""Reproduce the fixed Apple annotation sample from an authorized private snapshot."""
import argparse,hashlib,json,random,sqlite3,pathlib,os
ROOT=pathlib.Path(__file__).resolve().parents[1]
p=argparse.ArgumentParser();p.add_argument('--private-db',type=pathlib.Path,required=True);p.add_argument('--run-id',required=True);p.add_argument('--out',type=pathlib.Path,required=True);a=p.parse_args()
if a.out.resolve().is_relative_to(ROOT.resolve()):p.error('Private text must stay outside repository')
c=sqlite3.connect(a.private_db);c.row_factory=sqlite3.Row;apps={x['id']:x for x in json.loads((ROOT/'apps.json').read_text())};groups={}
for row in c.execute('SELECT * FROM review_observations WHERE rating<=2 AND run_id=? ORDER BY app_id,storefront,review_id',(a.run_id,)):
    r=dict(row);app=apps[r['app_id']];k=app['vertical'],r['storefront'];r['app']=app['name'];r['vertical']=app['vertical'];r['id']=hashlib.sha256((r['app_id']+'/'+r['review_id']).encode()).hexdigest()[:24];groups.setdefault(k,{})[r['id']]=r
rng=random.Random(27);records=[];seen=set()
for k,g in sorted(groups.items()):
    available=[v for i,v in g.items() if i not in seen]
    for r in rng.sample(available,min(4,len(available))):
        records.append({k:r[k] for k in ('id','app','app_id','vertical','storefront','rating','title','body')});seen.add(r['id'])
fd=os.open(a.out,os.O_WRONLY|os.O_CREAT|os.O_TRUNC,0o600)
with os.fdopen(fd,'w') as f:json.dump(records,f,ensure_ascii=False)
print('Private contextual annotation sample:',len(records))
