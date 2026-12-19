import gzip,json,pathlib,unittest
from quality_intel.analyze import contiguous_prefix
from quality_intel.expansion import summarize_archive,expanded_flags
from quality_intel.play import parse_listing
ROOT=pathlib.Path(__file__).resolve().parents[1]
class ExpansionTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.archive=json.loads(gzip.decompress((ROOT/'data/expansion_snapshot.json.gz').read_bytes()))
        cls.data=summarize_archive(cls.archive)
    def test_release_reproducibility(self):
        self.assertEqual(self.data,json.loads((ROOT/'dist/expansion.json').read_text()))
    def test_source_cells_unique_and_complete_mapping(self):
        cells=self.data['cells'];self.assertEqual(len(cells),144)
        self.assertEqual(len({(r['platform'],r['app_id'],r['country']) for r in cells}),144)
        self.assertEqual(self.data['stats']['apple_listing_count'],72)
        self.assertEqual(self.data['stats']['play_listing_count'],66)
        self.assertEqual(self.data['stats']['play_unmapped_count'],6)
        self.assertTrue(all(c.get('rating') is None or 0<=c['rating']<=5 for c in cells))
        self.assertTrue(all(c.get('rating_count') is None or c['rating_count']>=0 for c in cells))
    def test_no_published_review_text(self):
        cols=self.archive['review_columns'];self.assertEqual(len(cols),8)
        self.assertNotIn('body',cols);self.assertNotIn('author',cols)
        self.assertTrue(all(len(r)==8 and len(r[2])==24 for r in self.archive['apple_rows']))
        self.assertTrue(all('body' not in r and 'review_id' not in r for r in self.archive['play']['rows']))
    def test_quarantine_and_no_android_benchmarks(self):
        s=self.data['stats'];self.assertEqual(s['apple_observations'],1931);self.assertEqual(s['apple_empty_pages'],248);self.assertEqual(s['apple_coverage_holes'],24)
        self.assertEqual(s['eligible_benchmarks'],0)
        self.assertEqual(len(self.data['benchmarks']),18)
        self.assertTrue(all(not b['eligible'] and b['gap'] is None and b['peer_mean'] is None for b in self.data['benchmarks']))
    def test_contiguous_gate(self):
        def logs(ns):return [{'page':i+1,'status':'ok','record_count':n} for i,n in enumerate(ns)]
        self.assertEqual(contiguous_prefix(logs([50,50,0,50]),4),(2,True,True))
        self.assertEqual(contiguous_prefix(logs([0,50,0,0]),4),(0,True,False))
        self.assertEqual(contiguous_prefix(logs([50,0,0,0]),4),(1,False,True))
    def test_play_parse_and_mismatch(self):
        data={'@type':'SoftwareApplication','name':'Example','url':'https://play.google.com/store/apps/details?id=com.test.app','aggregateRating':{'ratingValue':'4.2','ratingCount':'42'}}
        page='<script type="application/ld+json">'+json.dumps(data)+'</script><div class="ClM7O">100K+</div>'
        row=parse_listing(page,'com.test.app');self.assertEqual(row['rating'],4.2);self.assertEqual(row['rating_count'],42);self.assertEqual(row['downloads_band'],'100K+')
        with self.assertRaises(ValueError):parse_listing(page,'wrong')
    def test_multilingual_keyword_fixture(self):
        for body in ['Ich möchte eine Erstattung','Je demande un remboursement','Voglio un rimborso','Quiero un reembolso']:
            self.assertIn('Billing / subscription',expanded_flags({'title':'','body':body},'Storage utilities'))
    def test_prior_pilot_hole_outside_window(self):
        p=json.loads((ROOT/'dist/analysis.json').read_text());g=next(g for g in p['groups'] if g['name']=='Retake' and g['country']=='us');r=next(m for m in g['members'] if m['name']=='Remini')
        self.assertTrue(r['coverage']['hole']);self.assertEqual(r['coverage']['prefix_pages'],2);self.assertEqual(r['matched']['n'],81);self.assertAlmostEqual(g['gap'],-0.2190462829351718)

    def test_listing_benchmark_identical_peers(self):
        for benchmark in self.data['listing_benchmarks']:
            peers=benchmark['peers'];self.assertGreaterEqual(len(peers),2)
            if benchmark['name']=='Cleanup':self.assertEqual(peers,['Cleaner Kit','Swipewipe'])
            for platform in ('ios','android'):
                rows=[r for r in self.data['cells'] if r['country']==benchmark['country'] and r['platform']==platform and r['app'] in peers]
                self.assertEqual(len(rows),len(peers))
                self.assertAlmostEqual(benchmark[platform]['peer_mean'],sum(r['rating'] for r in rows)/len(rows))
                self.assertAlmostEqual(benchmark[platform]['gap'],benchmark[platform]['rating']-benchmark[platform]['peer_mean'])
        retake=[b for b in self.data['listing_benchmarks'] if b['name']=='Retake']
        self.assertEqual(len(retake),6);self.assertTrue(all(b['android']['gap']<b['ios']['gap'] for b in retake))
