import csv, json, pathlib, tempfile, unittest, sqlite3
from unittest.mock import patch
from quality_intel.ingest import get_cell
from quality_intel.authorized import import_csv, FIELDS
from quality_intel.history import build,detect
from quality_intel.semantic import import_batch,publish,prepare_batch,report
from quality_intel.play import featured_cards

ROOT=pathlib.Path(__file__).resolve().parents[1]
APPS=json.loads((ROOT/'apps.json').read_text())
class V3(unittest.TestCase):
    def test_coherent_retry_no_splice(self):
        def row(n,good):return ('app','us',n,'https://example.com','2026-12-19','ok',[1] if good else [],None)
        with patch('quality_intel.ingest.get_page',side_effect=[row(1,False),row(2,True),row(1,True),row(2,False)]):
            chosen,attempts=get_cell('app','us',2)
        self.assertEqual([len(x[6]) for x in chosen],[1,0])
        self.assertEqual([a[-1] for a in attempts],[0,1])
    def test_complete_no_retry(self):
        with patch('quality_intel.ingest.get_page',return_value=('app','us',1,'u','date','ok',[1],None)) as mock:
            _,attempts=get_cell('app','us',1)
        self.assertEqual(mock.call_count,1);self.assertEqual(len(attempts),1)
    def test_dedup_selected_cards(self):
        card='<div class="EGFGHd"><div data-review-id="private-id" aria-label="Rated 2 stars out of five stars"><div class="h3YV2d">Poor &amp; slow</div></div></div>'
        result=featured_cards(card+card,'pkg')
        self.assertEqual(len(result),1);self.assertEqual(result[0]['body'],'Poor & slow');self.assertNotIn('private-id',str(result))
    def test_history_dedup_and_gating(self):
        def row(d,r,t='00'):return dict(app='Retake',country='us',platform='ios',rating=r,rating_count=1000,fetched_at=f'2026-12-{d:02}T{t}:00:00+00:00',codeway=True,url='https://example.com')
        rows=[row(d,4.0) for d in range(1,8)]+[row(8,3.8),row(8,3.7,'01')]
        h=build(rows);s=h['series'][0]
        self.assertEqual(len(s['observations']),8);self.assertEqual(s['monitor']['status'],'rating_shift');self.assertAlmostEqual(s['first_last_delta'],-.3)
        self.assertEqual(build(rows[:2])['alert_count'],0)
        self.assertEqual(build(rows[:7]+[row(19,3)])['series'][0]['monitor']['status'],'insufficient_recent_coverage')
    def test_semantic_strict_and_text_free(self):
        raw={'id':'a'*24,'app':'Retake','vertical':'AI photography','rating':1,'body':'They charged me for the trial','storefront':'us'}
        response={'id':raw['id'],'labels':['Billing / subscription'],'journey':'Paywall / billing'}
        self.assertIn('reviews',prepare_batch([raw]))
        records=import_batch([raw],[response],'ios');self.assertNotIn('body',records[0]);self.assertEqual(report(records)['n'],1)
        for bad in [response|{'extra':'raw'},response|{'id':'b'*24},response|{'labels':['bogus']}]:
            with self.assertRaises(ValueError):import_batch([raw],[bad],'ios')
    def test_authorized_import_idempotent_and_geo(self):
        with tempfile.TemporaryDirectory() as tmp:
            p=pathlib.Path(tmp);manifest=p/'manifest.json';entries=p/'rows.csv';db=p/'raw.sqlite'
            m={'provider':'test','access_basis':'test fixture only','geography':'device_language','exported_at':'2026-12-19T00:00:00Z','permission_confirmed':True}
            manifest.write_text(json.dumps(m))
            r=dict(review_id='private',app='Retake',platform='android',market='',language='en',posted_at='2026-12-17T00:00:00Z',updated_at='2026-12-17T00:00:00Z',rating='2',title='',body='private text')
            def write(rows):
                with entries.open('w') as f:w=csv.DictWriter(f,fieldnames=sorted(FIELDS));w.writeheader();w.writerows(rows)
            write([r]);first=import_csv(entries,manifest,db,APPS);second=import_csv(entries,manifest,db,APPS)
            self.assertEqual(first,second);self.assertEqual(second['cells'][0]['observations'],1);self.assertIsNone(second['cells'][0]['market']);self.assertFalse(second['benchmark_eligible']);self.assertNotIn('private text',str(second))
            write([r|{'updated_at':'2026-12-18T00:00:00Z','rating':'4'}]);result=import_csv(entries,manifest,db,APPS);self.assertEqual(result['cells'][0]['negative_count'],0)
            write([r]);self.assertEqual(import_csv(entries,manifest,db,APPS)['cells'][0]['negative_count'],0)
            write([r|{'market':'us'}])
            with self.assertRaises(ValueError):import_csv(entries,manifest,db,APPS)
            m['permission_confirmed']=False;manifest.write_text(json.dumps(m))
            with self.assertRaises(ValueError):import_csv(entries,manifest,db,APPS)
if __name__=='__main__':unittest.main()
