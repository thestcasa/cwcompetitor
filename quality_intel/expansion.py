"""Build an auditable cross-store release from authorized public observations.

Only normalized listing metadata, request coverage and derived review fields
are exported. No original text or reviewer identity. The historic pilot stays
separate. Apple review comparisons use the contiguous prefix; Google Play
listing snapshots are a distinct metric and cannot establish review incidence.
"""
import argparse, collections, datetime as dt, gzip, hashlib, json, pathlib, re, sqlite3
from .ingest import ROOT
from .analyze import contiguous_prefix, themes, wilson

MARKETS=('us','gb','de','fr','es','it')
# Keyword expansion, not a validated classifier; match language cues in text,
# never assume that the requested storefront is the reviewer's language.
LEXICON={
 'Billing / subscription':r'\b(abonnement[s]?|remboursement|prélèvement|abonnieren|abo|kündig\w*|erstattung|kostenpflichtig|bezahlen|abbonament\w*|rimborso|addebito|pagament\w*|suscripci[oó]n|reembolso|cobr\w*|cancelar|precio)\b',
 'Technical reliability':r'\b(ne fonctionne pas|ne marche pas|plantage|bloqu[ée]|erreur|absturz|stürzt ab|funktioniert nicht|fehler|hängt|non funziona|si blocca|errore|lento|no funciona|se cierra|se bloquea|error|fallo)\b',
 'Usability / access':r'\b(connexion|compte|difficile à utiliser|anmeldung|konto|zugriff|accesso|account|permessi|difficile da usare|iniciar sesi[oó]n|cuenta|permisos|dif[ií]cil de usar)\b',
 'Privacy / trust':r'\b(confidentialit[ée]|donn[ée]es personnelles|datenschutz|privatsphäre|daten löschen|privacy|dati personali|privacidad|datos personales)\b',
 'Tutor / speech quality':r'\b(prononciation|grammaire|microphone|aussprache|grammatik|spracherkennung|pronuncia|grammatica|microfono|pronunciaci[oó]n|gram[aá]tica|micr[oó]fono)\b',
 'Image output quality':r'\b(visage|flou|ressemblance|gesicht|unscharf|ähnlichkeit|volto|sfocat\w*|somiglianza|rostro|borros\w*|parecido)\b',
 'Cleaning effectiveness':r'\b(doublons|espace|supprim\w*|duplikate|speicherplatz|löschen|duplicat\w*|spazio|elimin\w*|duplicados|espacio|borrar)\b',
}
VERTICAL_LABELS={'Language learning':'Tutor / speech quality','AI photography':'Image output quality','Storage utilities':'Cleaning effectiveness'}

def expanded_flags(row, vertical):
    body=(row.get('title','')+' '+row.get('body','')).lower(); labels=set(themes(row,vertical))
    for label,pattern in LEXICON.items():
        if label in VERTICAL_LABELS.values() and label!=VERTICAL_LABELS[vertical]:continue
        if re.search(pattern,body,re.I):labels.add(label)
    return sorted(labels)

def make_archive(db, play, apps):
    con=sqlite3.connect(db);con.row_factory=sqlite3.Row
    run=dict(con.execute('SELECT * FROM runs WHERE finished_at IS NOT NULL ORDER BY started_at DESC LIMIT 1').fetchone());rid=run['run_id']
    appmap={a['id']:a for a in apps}
    logs=[dict(r) for r in con.execute('SELECT app_id,storefront,page,url,fetched_at,status,record_count FROM fetch_log WHERE run_id=? ORDER BY storefront,app_id,page',(rid,))]
    listings=[dict(r) for r in con.execute('SELECT * FROM listing_snapshot WHERE run_id=? ORDER BY storefront,app_id',(rid,))]
    rows=[]
    for raw in con.execute('SELECT * FROM review_observations WHERE run_id=? ORDER BY app_id,storefront,review_id',(rid,)):
        r=dict(raw);flags=expanded_flags(r,appmap[r['app_id']]['vertical']) if r['rating']<=2 else []
        # Hash without storefront so repeated appearances across storefronts can be diagnosed.
        ident=hashlib.sha256((r['app_id']+'/'+r['review_id']).encode()).hexdigest()[:24]
        page=int(re.search(r'/page=(\d+)/',r['source_url']).group(1))
        rows.append([r['app_id'],r['storefront'],ident,r['updated_at'][:10],r['rating'],r['version'],page,flags])
    attempts=[dict(r) for r in con.execute("SELECT * FROM cell_attempts WHERE run_id=? ORDER BY storefront,app_id,attempt",(rid,))] if con.execute("SELECT 1 FROM sqlite_master WHERE name='cell_attempts'").fetchone() else []
    con.close()
    if any("private_cards" in r for r in play["rows"]): raise ValueError("Private cards cannot be archived")
    return {'cell_attempts':attempts,'schema_version':1,'apps':apps,'apple_run':run,'apple_fetches':logs,'apple_listings':listings,
            'apple_rows':rows,'play':play,'review_columns':['app_id','storefront','hashed_review_id','date','rating','version','page','theme_flags']}

def write_archive(path,archive):
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_bytes(gzip.compress(json.dumps(archive,ensure_ascii=False,separators=(',',':'),sort_keys=True).encode(),mtime=0))

def summarize_archive(a):
    apps=a['apps'];run=a['apple_run'];markets=run['storefronts'].split(','); end=dt.date.fromisoformat(run['started_at'][:10])-dt.timedelta(days=1)
    logs_by=collections.defaultdict(list); rows_by=collections.defaultdict(list)
    for log in a['apple_fetches']:logs_by[log['app_id'],log['storefront']].append(log)
    for r in a['apple_rows']:rows_by[r[0],r[1]].append(r)
    listings={(r['app_id'],r['storefront']):r for r in a['apple_listings']};out=[];prefix_records={}
    for country in markets:
      for app in apps:
        key=app['id'],country; logs=logs_by[key]; rows=rows_by[key];p,hole,complete=contiguous_prefix(logs,run['pages'])
        usable=[r for r in rows if r[6]<=p and r[3]<=str(end)];prefix_records[key]=usable
        status='missing' if not p else 'partial' if hole or p<run['pages'] or not complete else 'complete'
        listing=listings.get(key)
        out.append({'platform':'ios','app_id':app['id'],'app':app['name'],'vertical':app['vertical'],'codeway':app['codeway'],'country':country,
                    'status':'ok' if listing else 'missing','url':listing['url'] if listing else None,'fetched_at':listing['fetched_at'] if listing else None,
                    'rating':listing['rating'] if listing else None,'rating_count':listing['rating_count'] if listing else None,'version':listing['version'] if listing else None,
                    'review_coverage':status,'pages_requested':run['pages'],'pages_nonempty':sum(x['record_count']>0 for x in logs),'prefix_pages':p,'hole':hole,
                    'captured_n':len(rows),'prefix_n':len(usable),'coverage_start':min((r[3] for r in usable),default=None),'coverage_end':max((r[3] for r in usable),default=None)})
    benchmarks=[]
    for country in markets:
      for vertical in dict.fromkeys(x['vertical'] for x in apps):
        selected=[x for x in apps if x['vertical']==vertical]; members=[]
        cells=[next(x for x in out if x['app_id']==app['id'] and x['country']==country) for app in selected]
        # Expanded snapshot is stricter than the pilot: all requested pages must contain rows.
        complete=all(c['review_coverage']=='complete' and c['prefix_n'] for c in cells)
        start=max([end-dt.timedelta(days=29)]+[dt.date.fromisoformat(c['coverage_start'])+dt.timedelta(days=1) for c in cells if c['coverage_start']]) if complete else None
        if start is not None and start>end:start=None
        for app in selected:
            rows=[r for r in prefix_records[app['id'],country] if start and str(start)<=r[3]<=str(end)]
            n=len(rows); k=sum(r[4]<=2 for r in rows); counts=collections.Counter(t for r in rows if r[4]<=2 for t in r[7]);members.append({'app':app['name'],'codeway':app['codeway'],'n':n,'negative':k,'rate':k/n if n else None,'ci':wilson(k,n),'themes':dict(counts)})
        eligible=bool(start and all(m['n']>=20 for m in members)); mean=sum(m['rate'] for m in members if not m['codeway'])/3 if eligible else None
        target=next(m for m in members if m['codeway']);benchmarks.append({'country':country,'vertical':vertical,'name':target['app'],'window_start':str(start) if start else None,'window_end':str(end),'eligible':eligible,'peer_mean':mean,'gap':target['rate']-mean if eligible else None,'members':members,'reason':None if eligible else 'Incomplete contiguous feed coverage' if not complete else 'Insufficient comparable written reviews'})
    play=a['play'];out.extend(play['rows'])
    # Compare identical peer identities within market and store. This is a
    # descriptive historical listing-rating contrast, NOT written-review quality.
    listing_benchmarks=[]
    lookup={(c['app_id'],c['country'],c['platform']):c for c in out}
    for country in markets:
      for vertical in dict.fromkeys(app['vertical'] for app in apps):
        members=[app for app in apps if app['vertical']==vertical];target=next(app for app in members if app['codeway'])
        def rating_for(app,platform):
            c=lookup.get((app['id'],country,platform),{});return c.get('rating') if c.get('status')=='ok' else None
        peers=[app for app in members if not app['codeway'] and all(rating_for(app,p) is not None for p in ('ios','android'))]
        scores={}
        for p in ('ios','android'):
            rate=rating_for(target,p); mean=sum(rating_for(app,p) for app in peers)/len(peers) if len(peers)>=2 and rate is not None else None
            scores[p]={'rating':rate,'peer_mean':mean,'gap':rate-mean if mean is not None else None}
        listing_benchmarks.append({'country':country,'name':target['name'],'peers':[app['name'] for app in peers],**scores})
    stats={'apple_observations':len(a['apple_rows']),'apple_unique_ids':len({(r[0],r[2]) for r in a['apple_rows']}),'apple_pages':len(a['apple_fetches']),
           'apple_empty_pages':sum(log['record_count']==0 and log['status']=='ok' for log in a['apple_fetches']),
           'apple_http_ok':sum(log['status']=='ok' for log in a['apple_fetches']),
           'apple_coverage_holes':sum(c.get('hole',False) for c in out),'apple_listing_count':len(a['apple_listings']),
           'play_listing_count':sum(r['status']=='ok' for r in play['rows']), 'play_unmapped_count':sum(r['status']=='unmapped' for r in play['rows']),
           'play_featured_card_appearances':sum(r.get('featured_card_count',0) for r in play['rows']), 'eligible_benchmarks':sum(b['eligible'] for b in benchmarks)}
    return {'schema_version':1,'markets':markets,'apple_run':run,'play_run':{k:v for k,v in play.items() if k!='rows'},'stats':stats,'cells':out,'benchmarks':benchmarks,'listing_benchmarks':listing_benchmarks}

def main():
    p=argparse.ArgumentParser();p.add_argument('--db',type=pathlib.Path);p.add_argument('--play',type=pathlib.Path);p.add_argument('--archive',type=pathlib.Path,required=True);p.add_argument('--out',type=pathlib.Path,required=True);a=p.parse_args()
    if a.db and a.play:
        archive=make_archive(a.db,json.loads(a.play.read_text()),json.loads((ROOT/'apps.json').read_text()));write_archive(a.archive,archive)
    else: archive=json.loads(gzip.decompress(a.archive.read_bytes()))
    result=summarize_archive(archive);a.out.parent.mkdir(parents=True,exist_ok=True);a.out.write_text(json.dumps(result,ensure_ascii=False,separators=(',',':'))+'\n');print(result['stats'])

if __name__=='__main__':main()
