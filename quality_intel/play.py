"""Public Google Play listing observations (no private developer API).

Collect only public JSON-LD listing metadata and counts of the
store's selected visible review cards. These cards are NOT a recent-review
sample and are never used for negative-share benchmarks. By default no raw
text is written; explicit private export stores selected text and hashed IDs
outside the repository for contextual annotation. Never exports reviewer names.
"""
import argparse, concurrent.futures, datetime as dt, hashlib, html, json, pathlib, re, time
import urllib.error, urllib.parse, urllib.request
from .ingest import ROOT

PACKAGES = {
 'Learna':'com.codeway.aitutor', 'Praktika':'ai.praktika.android',
 'Speak':'com.selabs.speak', 'Loora':'com.loora.app',
 'Retake':'com.codespaceapps.you', 'FaceApp':'io.faceapp',
 'Remini':'com.bigwinepot.nwdn.international', 'Facetune':'com.lightricks.facetune.free',
 'Cleanup':'com.storage.androidcleaner', 'Cleaner Kit':'phone.storage.cleaner.photo.cleanup',
 'Swipewipe':'com.afternoonproducts.swipewipe', 'Clever Cleaner':None,
}
MARKETS=('us','gb','de','fr','es','it')

def stamp(): return dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds')

def parse_listing(page, package):
    for match in re.finditer(r'<script[^>]+type=[\"\']application/ld\+json[\"\'][^>]*>(.*?)</script>',page,re.S):
        data=json.loads(match.group(1))
        if data.get('@type')=='SoftwareApplication': break
    else: raise ValueError('SoftwareApplication JSON-LD not found')
    if urllib.parse.parse_qs(urllib.parse.urlparse(data.get('url','')).query).get('id')!=[package]:
        raise ValueError('Listing package mismatch')
    rating=data.get('aggregateRating') or {}; score=float(rating['ratingValue']) if 'ratingValue' in rating else None
    count=int(rating['ratingCount']) if 'ratingCount' in rating else None
    if score is not None and not 0<=score<=5 or count is not None and count<0: raise ValueError('Invalid aggregate rating')
    match=re.search(r'<div class="ClM7O">([\d.,]+[KMB]?\+)</div>',page)
    # Only the selected, visible cards, not the embedded recommended records.
    ids=set()
    for card in re.split(r'<div class="EGFGHd"',page)[1:]:
        review=re.search(r'data-review-id="([^\"]+)"',card)
        body=re.search(r'<div class="h3YV2d">(.*?)</div>',card,re.S)
        if review and body and html.unescape(re.sub('<[^>]+>','',body.group(1))).strip():ids.add(review.group(1))
    return {'title':data['name'],'seller':(data.get('author') or {}).get('name'),
            'rating':score,'rating_count':count,'downloads_band':match.group(1) if match else None,
            'featured_card_count':len(ids)}

def featured_cards(page, package):
    """Selected visible reviews, never a representative or recent sample."""
    found={}
    for card in re.split(r'<div class="EGFGHd"',page)[1:]:
        ident=re.search(r'data-review-id="([^"]+)"',card)
        body=re.search(r'<div class="h3YV2d">(.*?)</div>',card,re.S)
        score=re.search(r'Rated ([1-5]) stars? out of five stars',card)
        if not (ident and body and score): continue
        key=hashlib.sha256((package+'/'+ident.group(1)).encode()).hexdigest()[:24]
        value=html.unescape(re.sub('<[^>]+>','',body.group(1))).strip()
        if value: found[key]={'id':key,'rating':int(score.group(1)),'body':value}
    return list(found.values())

def collect_cell(app, country, private_cards=False):
    package=PACKAGES[app['name']]; base={'platform':'android','app_id':app['id'],'app':app['name'],'vertical':app['vertical'],
        'codeway':app['codeway'],'country':country,'requested_language':'en','package':package,'fetched_at':stamp()}
    if not package:return base|{'status':'unmapped','url':None,'reason':'No matching official Android listing verified'}
    url='https://play.google.com/store/apps/details?'+urllib.parse.urlencode({'id':package,'hl':'en','gl':country})
    base|={'url':url}
    for attempt in range(2):
        try:
            request=urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0 (compatible; QualityIntelligenceResearch/1.0)'})
            with urllib.request.urlopen(request,timeout=25) as response: page=response.read().decode('utf-8')
            return base|parse_listing(page,package)|{'status':'ok','fetched_at':stamp()}|({'private_cards':featured_cards(page,package)} if private_cards else {})
        except urllib.error.HTTPError as error:
            if error.code not in {408,429,500,502,503,504}:return base|{'status':'unavailable','reason':f'HTTP {error.code}'}
            reason=f'HTTP {error.code}'
        except (ValueError, KeyError, urllib.error.URLError, TimeoutError) as error: reason=str(error)[:160]
        if attempt==0:time.sleep(2)
    return base|{'status':'error','reason':reason}

def collect(apps, countries, workers=4, private_cards=False):
    started=stamp(); jobs=[(a,c) for c in countries for a in apps]
    with concurrent.futures.ThreadPoolExecutor(max_workers=workers) as pool:
        rows=list(pool.map(lambda job:collect_cell(*job,private_cards=private_cards),jobs))
    return {'started_at':started,'finished_at':stamp(),'source':'Google Play public listing JSON-LD','rows':rows}

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--out',type=pathlib.Path,required=True);p.add_argument('--private-cards',type=pathlib.Path);p.add_argument('--countries',nargs='+',default=list(MARKETS));p.add_argument('--workers',type=int,default=4,choices=range(1,7));a=p.parse_args()
    result=collect(json.loads((ROOT/'apps.json').read_text()),a.countries,a.workers,bool(a.private_cards))
    if a.private_cards:
        if a.private_cards.resolve().is_relative_to(ROOT.resolve()):
            p.error('Private review text must stay outside the repository')
        private=[{k:r[k] for k in ('app','app_id','vertical','country','package','url')}|{'cards':r.pop('private_cards',[])} for r in result['rows']]
        import os
        fd=os.open(a.private_cards,os.O_WRONLY|os.O_CREAT|os.O_TRUNC,0o600)
        with os.fdopen(fd,'w') as f: json.dump(private,f,ensure_ascii=False)
    a.out.parent.mkdir(parents=True,exist_ok=True);a.out.write_text(json.dumps(result,ensure_ascii=False,indent=2)); print('Play listing status:',{s:sum(r['status']==s for r in result['rows']) for s in sorted({r['status'] for r in result['rows']})})
