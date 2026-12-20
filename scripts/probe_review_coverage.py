"""Small, bounded public-feed capacity probe; publishes aggregate diagnostics only.

Probe one complete set of peers per chosen product/market, and only fetch deeper
pages if every first page is nonempty. This avoids spending requests on known
unusable groups. A probe is never benchmark evidence or a production release.
"""
import argparse
import concurrent.futures
import datetime as dt
import json
import pathlib
import sys

ROOT=pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
from quality_intel.ingest import get_page
from quality_intel.expansion import MARKETS

def probe(apps, markets, products, max_pages, fetch=get_page):
    groups=[]
    for product in products:
        target=next(a for a in apps if a['name']==product and a['codeway'])
        peers=[a for a in apps if a['vertical']==target['vertical']]
        for market in markets:
            cells={a['id']:{'app':a['name'],'pages':[],'ids':set()} for a in peers}
            with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
                for page in range(1,max_pages+1):
                    rr=list(pool.map(lambda a:fetch(a['id'],market,page),peers))
                    for r in rr:
                        c=cells[r[0]];c['pages'].append({'page':page,'status':r[5],'count':len(r[6])})
                        c['ids'].update(x[0] for x in r[6])
                    if any(r[5]!='ok' or not r[6] for r in rr):break
            results=[{'app':c['app'],'pages':c['pages'],'unique_reviews':len(c['ids'])} for c in cells.values()]
            groups.append({'product':product,'market':market,'cells':results,
                           'first_page_complete':all(c['pages'][0]['status']=='ok' and c['pages'][0]['count']>0 for c in results),
                           'raw_min_n':min(c['unique_reviews'] for c in results)})
    return {'date':dt.datetime.now(dt.timezone.utc).isoformat(),'source':'apple public RSS','max_pages':max_pages,
            'groups':groups,'groups_with_all_first_pages':sum(g['first_page_complete'] for g in groups),
            'published_benchmark':False,'note':'Counts are probe diagnostics only; matched window, contiguous coverage, unique identity across storefronts and release approval still required.'}

def main():
    apps=json.loads((ROOT/'apps.json').read_text())
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--markets',nargs='+',choices=MARKETS,required=True)
    p.add_argument('--products',nargs='+',choices=[a['name'] for a in apps if a['codeway']],required=True)
    p.add_argument('--max-pages',type=int,choices=range(1,11),default=1)
    p.add_argument('--out',type=pathlib.Path,required=True)
    args=p.parse_args()
    result=probe(apps,list(dict.fromkeys(args.markets)),list(dict.fromkeys(args.products)),args.max_pages)
    args.out.parent.mkdir(parents=True,exist_ok=True)
    args.out.write_text(json.dumps(result,indent=2)+'\n')
    print(result['groups_with_all_first_pages'],'/',len(result['groups']),'groups have nonempty first pages; no benchmark promoted')
if __name__=='__main__':main()
