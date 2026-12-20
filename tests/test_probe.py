import unittest,json
from scripts.probe_review_coverage import probe,ROOT

class ProbeTests(unittest.TestCase):
    def setUp(self):
        self.apps=json.loads((ROOT/'apps.json').read_text())
    def test_partial_group_does_not_fetch_deeper(self):
        calls=[]
        def fetch(a,c,p):
            calls.append(p)
            return a,c,p,"url","date","ok",([] if a==self.apps[0]["id"] else [("id",)]),None
        r=probe(self.apps,["us"],["Learna"],4,fetch)
        self.assertEqual(calls,[1]*4)
        self.assertFalse(r["groups"][0]["first_page_complete"])
        self.assertFalse(r["published_benchmark"])
    def test_complete_group_deduplicates_before_count(self):
        calls=[]
        def fetch(a,c,p):
            calls.append(p)
            return a,c,p,"url","date","ok",[("id1",),("id2",)],None
        r=probe(self.apps,["us"],["Learna"],2,fetch)
        self.assertEqual(len(calls),8)
        self.assertEqual(r["groups"][0]["raw_min_n"],2)
        self.assertTrue(r["groups"][0]["first_page_complete"])
        self.assertNotIn("id1",json.dumps(r))
