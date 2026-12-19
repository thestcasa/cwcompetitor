"""Private authorized written-review import. Never publishes review text.

Input is a provider-neutral export obtained with permission. The manifest
declares the provider, access basis and geography semantics; it does not
prove completeness, nor grant permission to collect a source.
"""
import argparse, csv, datetime as dt, hashlib, json, pathlib, sqlite3
from .ingest import ROOT
from .play import PACKAGES, MARKETS
from .expansion import expanded_flags

FIELDS={'review_id','app','platform','market','language','posted_at','updated_at','rating','title','body'}
SCHEMA="""CREATE TABLE IF NOT EXISTS imported (
 provider TEXT, platform TEXT, app TEXT, review_key TEXT, market TEXT, language TEXT,
 posted_at TEXT, updated_at TEXT, rating INTEGER, title TEXT, body TEXT,
 PRIMARY KEY(provider,platform,app,review_key,market));
CREATE TABLE IF NOT EXISTS imports (digest TEXT PRIMARY KEY, provider TEXT, manifest TEXT, rows INTEGER);"""

def timestamp(value):
    x=dt.datetime.fromisoformat(value.replace('Z','+00:00'))
    if x.tzinfo is None: raise ValueError('Timestamps require UTC offset')
    return x.astimezone(dt.timezone.utc).isoformat()

def import_csv(csv_path, manifest_path, db_path, apps):
    if db_path.resolve().is_relative_to(ROOT.resolve()):
        raise ValueError('Authorized raw database must be outside repository')
    m=json.loads(manifest_path.read_text())
    for k in ('provider','access_basis','geography','exported_at'):
        if not isinstance(m.get(k),str) or not m[k].strip(): raise ValueError(f'Missing manifest {k}')
    if m['geography'] not in {'storefront','device_language','unknown'}:raise ValueError('Unknown geography semantics')
    timestamp(m['exported_at'])
    if not m.get('permission_confirmed') is True:raise ValueError('Permission confirmation required')
    records=[];appmap={a['name']:a for a in apps}
    with csv_path.open(encoding='utf-8-sig',newline='') as f:
        reader=csv.DictReader(f)
        if not FIELDS.issubset(reader.fieldnames or []):raise ValueError('Missing required CSV columns')
        for n,r in enumerate(reader,2):
            try:
                if r['app'] not in appmap or r['platform'] not in {'ios','android'}:raise ValueError('Unknown app/platform')
                if r['platform']=='android' and not PACKAGES[r['app']]:raise ValueError('Unverified Android mapping')
                if m['geography']=='storefront' and r['market'] not in MARKETS:raise ValueError('Unknown storefront')
                if m['geography']!='storefront' and r['market']:raise ValueError('Cannot infer market from language')
                if not r['review_id'].strip():raise ValueError('Missing review identity')
                posted=timestamp(r['posted_at']);updated=timestamp(r['updated_at']);rating=int(r['rating'])
                if not 1<=rating<=5 or posted>updated:raise ValueError('Invalid rating/date')
                key=hashlib.sha256((m['provider']+'/'+r['platform']+'/'+r['app']+'/'+r['review_id']).encode()).hexdigest()[:24]
                records.append((m['provider'],r['platform'],r['app'],key,r['market'],r['language'],posted,updated,rating,r['title'],r['body']))
            except (ValueError,TypeError,KeyError) as ex:raise ValueError(f'Row {n}: {ex}') from ex
    digest=hashlib.sha256(csv_path.read_bytes()+manifest_path.read_bytes()).hexdigest()
    import os
    db_path.parent.mkdir(parents=True,exist_ok=True)
    fd=os.open(db_path,os.O_CREAT|os.O_RDWR,0o600);os.close(fd);os.chmod(db_path,0o600)
    with sqlite3.connect(db_path) as c:
        c.executescript(SCHEMA)
        c.executemany("""INSERT INTO imported VALUES (?,?,?,?,?,?,?,?,?,?,?)
        ON CONFLICT(provider,platform,app,review_key,market) DO UPDATE SET language=excluded.language,
        posted_at=excluded.posted_at,updated_at=excluded.updated_at,rating=excluded.rating,title=excluded.title,body=excluded.body
        WHERE excluded.updated_at >= imported.updated_at""",records)
        c.execute('INSERT OR IGNORE INTO imports VALUES (?,?,?,?)',(digest,m['provider'],json.dumps(m),len(records)))
        groups=[]
        for platform,app,market,language,n,neg in c.execute("""SELECT platform,app,market,language,count(*),sum(rating<=2)
          FROM imported WHERE provider=? GROUP BY platform,app,market,language""",(m['provider'],)):
            groups.append(dict(platform=platform,app=app,market=market or None,language=language or None,observations=n,negative_count=neg))
    return {'provider':m['provider'],'geography':m['geography'],'exported_at':m['exported_at'],'imported_rows':len(records),'cells':groups,
            'benchmark_eligible':False,'reason':'Export completeness and comparable windows not independently verified'}

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--csv',type=pathlib.Path,required=True);p.add_argument('--manifest',type=pathlib.Path,required=True);p.add_argument('--private-db',type=pathlib.Path,required=True);p.add_argument('--summary',type=pathlib.Path,required=True);a=p.parse_args()
    result=import_csv(a.csv,a.manifest,a.private_db,json.loads((ROOT/'apps.json').read_text()));a.summary.write_text(json.dumps(result,indent=2));print('Imported',result['imported_rows'],'rows; no benchmark promoted')
