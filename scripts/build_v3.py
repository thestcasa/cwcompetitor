"""Rebuild V3 public decision-support artifacts from sanitized release data."""
import json, pathlib, sys
ROOT=pathlib.Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT))
from quality_intel.history import build,from_pilot,from_expansion
from quality_intel.opportunities import build as opportunities
def load(path):return json.loads((ROOT/path).read_text())
def dump(path,d): (ROOT/path).write_text(json.dumps(d,ensure_ascii=True,separators=(',',':'))+'\n')
pilot=load('dist/analysis.json');exp=load('dist/expansion.json');semantic=load('data/semantic_audit.json');health=load('data/source_probe.json')
dump('dist/research.json',health|{'semantic':semantic})
dump('dist/history.json',build(from_pilot(pilot)+from_expansion(exp)))
(ROOT/'dist/opportunities.json').write_text(json.dumps(opportunities(pilot,exp,semantic),ensure_ascii=False,indent=2)+'\n')
# Publish the latest aggregate-only source probe if present, separately from benchmark data.
probes=sorted((ROOT/'data').glob('coverage_probe_*.json'))
if probes:
    dump('dist/coverage_probe.json',json.loads(probes[-1].read_text()))
