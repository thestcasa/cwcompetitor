"""Public Apple RSS reviews and iTunes Lookup, with request lineage."""
import argparse
import concurrent.futures
import datetime as dt
import json
import pathlib
import sqlite3
import time
import urllib.request
import urllib.error
import uuid

ROOT = pathlib.Path(__file__).resolve().parents[1]
SCHEMA = """
CREATE TABLE IF NOT EXISTS reviews (
 app_id TEXT, storefront TEXT, review_id TEXT, updated_at TEXT NOT NULL,
 rating INTEGER CHECK(rating BETWEEN 1 AND 5), version TEXT, title TEXT, body TEXT,
 first_seen TEXT NOT NULL, last_seen TEXT NOT NULL, source_url TEXT NOT NULL,
 PRIMARY KEY(app_id,storefront,review_id));
CREATE TABLE IF NOT EXISTS review_observations (
 run_id TEXT, app_id TEXT, storefront TEXT, review_id TEXT, updated_at TEXT,
 rating INTEGER, version TEXT, title TEXT, body TEXT, source_url TEXT,
 PRIMARY KEY(run_id,app_id,storefront,review_id));
CREATE TABLE IF NOT EXISTS fetch_log (
 run_id TEXT, app_id TEXT, storefront TEXT, page INTEGER, url TEXT,
 fetched_at TEXT, status TEXT, record_count INTEGER, error TEXT,
 PRIMARY KEY(run_id,app_id,storefront,page));
CREATE TABLE IF NOT EXISTS cell_attempts (
 run_id TEXT, app_id TEXT, storefront TEXT, attempt INTEGER,
 fetched_at TEXT, nonempty_pages INTEGER, contiguous_pages INTEGER, errors INTEGER, selected INTEGER,
 PRIMARY KEY(run_id,app_id,storefront,attempt));
CREATE TABLE IF NOT EXISTS listing_snapshot (
 run_id TEXT, app_id TEXT, storefront TEXT, fetched_at TEXT, title TEXT, seller TEXT,
 rating REAL, rating_count INTEGER, version TEXT, release_date TEXT, url TEXT,
 PRIMARY KEY(run_id,app_id,storefront));
CREATE TABLE IF NOT EXISTS runs (
 run_id TEXT PRIMARY KEY, started_at TEXT, finished_at TEXT, storefronts TEXT, pages INTEGER);
"""

def now():
    return dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds")

def connect(path):
    conn = sqlite3.connect(path)
    conn.row_factory = sqlite3.Row
    conn.executescript(SCHEMA)
    return conn

def fetch_json(url):
    for attempt in range(3):
        try:
            request = urllib.request.Request(url, headers={"User-Agent":"CrossAppQualityPrototype/0.1 (research)"})
            with urllib.request.urlopen(request, timeout=18) as response:
                return json.load(response)
        except (urllib.error.URLError, TimeoutError, ValueError) as exc:
            if isinstance(exc, urllib.error.HTTPError) and exc.code not in {408,429,500,502,503,504}:
                raise
            if attempt == 2:
                raise
            time.sleep(2**attempt)

def rss_url(app_id, country, page):
    return f"https://itunes.apple.com/{country}/rss/customerreviews/page={page}/id={app_id}/sortby=mostrecent/json"

def parse_reviews(payload):
    if not isinstance(payload.get("feed"), dict):
        raise ValueError("Missing RSS feed")
    entries = payload["feed"].get("entry", [])
    if not isinstance(entries, list):
        raise ValueError("Unexpected RSS entry type")
    reviews=[]
    for e in entries:
        if "im:rating" not in e: # Some RSS pages include app metadata.
            continue
        def label(k): return e.get(k,{}).get("label","")
        rating=int(label("im:rating"))
        review_id=label("id")
        updated=dt.datetime.fromisoformat(label("updated")).astimezone(dt.timezone.utc).isoformat()
        if not review_id or not 1<=rating<=5:
            raise ValueError("Invalid review record")
        reviews.append((review_id,updated,rating,label("im:version"),label("title"),label("content")))
    return reviews

def get_page(app_id, country, page):
    url=rss_url(app_id,country,page)
    try:
        records=parse_reviews(fetch_json(url))
        return app_id,country,page,url,now(),"ok",records,None
    except Exception as exc:
        return app_id,country,page,url,now(),"error",[],str(exc)[:300]

def persist_page(conn,run_id,result):
    app_id,country,page,url,fetched,status,records,error=result
    conn.execute("INSERT OR REPLACE INTO fetch_log VALUES (?,?,?,?,?,?,?,?,?)",
                 (run_id,app_id,country,page,url,fetched,status,len(records),error))
    for review_id,updated,rating,version,title,body in records:
        # Keep a canonical row, preserving first-seen and rejecting stale edits.
        conn.execute("""INSERT INTO reviews VALUES (?,?,?,?,?,?,?,?,?,?,?)
        ON CONFLICT(app_id,storefront,review_id) DO UPDATE SET
          updated_at=excluded.updated_at,rating=excluded.rating,version=excluded.version,
          title=excluded.title,body=excluded.body,last_seen=excluded.last_seen,source_url=excluded.source_url
        WHERE excluded.updated_at >= reviews.updated_at""",
        (app_id,country,review_id,updated,rating,version,title,body,fetched,fetched,url))
        conn.execute("UPDATE reviews SET last_seen=MAX(last_seen,?) WHERE app_id=? AND storefront=? AND review_id=?",
                     (fetched,app_id,country,review_id))
        conn.execute("""INSERT INTO review_observations VALUES (?,?,?,?,?,?,?,?,?,?)
        ON CONFLICT(run_id,app_id,storefront,review_id) DO UPDATE SET
          updated_at=excluded.updated_at,rating=excluded.rating,version=excluded.version,
          title=excluded.title,body=excluded.body,source_url=excluded.source_url
        WHERE excluded.updated_at >= review_observations.updated_at""",
        (run_id,app_id,country,review_id,updated,rating,version,title,body,url))
    conn.commit()

def score_cell(rows):
    prefix=0
    for row in rows:
        if row[5]!="ok" or not row[6]: break
        prefix+=1
    return prefix,sum(bool(r[6]) and r[5]=="ok" for r in rows),-sum(r[5]!="ok" for r in rows)

def get_cell(app_id,country,pages,repair=True):
    """Retry a cell once, preserving one coherent page sequence."""
    attempts=[[get_page(app_id,country,p) for p in range(1,pages+1)]]
    if repair and score_cell(attempts[0])[0]<pages:
        attempts.append([get_page(app_id,country,p) for p in range(1,pages+1)])
    chosen=max(range(len(attempts)),key=lambda i:(score_cell(attempts[i]),i))
    return attempts[chosen],[(i+1,rows[-1][4],score_cell(rows)[1],score_cell(rows)[0],-score_cell(rows)[2],int(i==chosen)) for i,rows in enumerate(attempts)]

def ingest(path, apps, countries, pages, workers, repair=True):
    run_id=uuid.uuid4().hex[:12]
    conn=connect(path)
    conn.execute("INSERT INTO runs VALUES (?,?,?,?,?)",
                 (run_id,now(),None,",".join(countries),pages))
    conn.commit()
    for country in countries:
        ids=",".join(a["id"] for a in apps)
        url=f"https://itunes.apple.com/lookup?id={ids}&country={country}&entity=software"
        try:
            rows=fetch_json(url)["results"]
            for row in rows:
                if str(row.get("trackId")) not in ids.split(","): continue
                conn.execute("INSERT OR REPLACE INTO listing_snapshot VALUES (?,?,?,?,?,?,?,?,?,?,?)",(
                    run_id,str(row["trackId"]),country,now(),row.get("trackName"),row.get("sellerName"),
                    row.get("averageUserRating"),row.get("userRatingCount"),row.get("version"),
                    row.get("currentVersionReleaseDate"),row.get("trackViewUrl")))
            conn.commit()
            print(f"Metadata {country}: {len(rows)} results",flush=True)
        except Exception as exc:
            print(f"Metadata {country} unavailable: {exc}",flush=True)
    jobs=[(a["id"],c) for c in countries for a in apps]
    with concurrent.futures.ThreadPoolExecutor(max_workers=workers) as pool:
        futures=[pool.submit(get_cell,*job,pages,repair) for job in jobs]
        for j,future in enumerate(concurrent.futures.as_completed(futures),1):
            rows,attempts=future.result()
            for row in rows: persist_page(conn,run_id,row)
            conn.executemany("INSERT INTO cell_attempts VALUES (?,?,?,?,?,?,?,?,?)",[(run_id,rows[0][0],rows[0][1],*a) for a in attempts]);conn.commit()
            if j%6==0 or j==len(jobs):
                print(f"{j}/{len(jobs)} cells, last prefix {score_cell(rows)[0]}/{pages}",flush=True)
    conn.execute("UPDATE runs SET finished_at=? WHERE run_id=?",(now(),run_id))
    conn.commit()
    print("Run",run_id,"unique observations",conn.execute("SELECT COUNT(*) FROM review_observations WHERE run_id=?",(run_id,)).fetchone()[0],flush=True)
    conn.close()
    return run_id

if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--db",type=pathlib.Path,default=ROOT/"data/reviews.sqlite")
    parser.add_argument("--countries",nargs="+",default=["us","gb"])
    parser.add_argument("--pages",type=int,default=4,choices=range(1,11))
    parser.add_argument("--workers",type=int,default=4,choices=range(1,9))
    args=parser.parse_args()
    args.db.parent.mkdir(parents=True,exist_ok=True)
    ingest(args.db,json.loads((ROOT/"apps.json").read_text()),args.countries,args.pages,args.workers)
