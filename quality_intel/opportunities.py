"""Generate decision-support backlog from published release measurements."""
import json
from .ingest import ROOT

def build(pilot,exp,semantic):
    retake=[b for b in exp['listing_benchmarks'] if b['name']=='Retake' and b['android']['gap'] is not None and b['ios']['gap'] is not None]
    cleanup=next(g for g in pilot['groups'] if g['name']=='Cleanup' and g['country']=='gb')
    cl=next(m for m in cleanup['members'] if m['codeway'])['matched']
    overall=next(g for g in pilot['groups'] if g['name']=='Cleanup' and g['country']=='all')
    comparable=next(m for m in overall['common_window']['markets'] if m['country']=='gb')
    learna=next(g for g in pilot['groups'] if g['name']=='Learna' and g['country']=='all')
    lm=next(m for m in learna['members'] if m['codeway'])['matched']
    counts=lambda app,platform,label:sum(r['app']==app and r['platform']==platform and label in r['labels'] for r in semantic['records'])
    rows=[
      {'app':'Retake','rank':1,'title':'Investigate Android quality gap','confidence':'Repeated descriptive signal','scope':'All 6 markets · listing ratings',
       'evidence':f"Android peer-relative gap is worse than iOS in {sum(b['android']['gap']<b['ios']['gap'] for b in retake)} of {len(retake)} matched storefronts; Android gaps range {min(b['android']['gap'] for b in retake):+.2f} to {max(b['android']['gap'] for b in retake):+.2f} stars. Selected Android reviews mention output quality ({counts('Retake','android','Image output quality')}) and subscription friction ({counts('Retake','android','Billing / subscription')}); they are qualitative only.",
       'hypothesis':'Platform-specific generation or subscription friction may be contributing. Listing cohort, acquisition, and version mix may also explain the gap.',
       'owner':'Retake product + Android + data','next':'Break down output acceptance, generation errors and latency by platform, device, model version, acquisition source and release. Run matched device tests before proposing a rollout.',
       'metric':'Accepted outputs per successful generation; failure and retry rate','guardrail':'Latency, cost per accepted output, refund rate; identity preservation judged with consented data','href':'#markets/all/both/Retake'},
      {'app':'Cleanup','rank':2,'title':'Investigate billing clarity in the UK','confidence':'Directional pilot signal','scope':'UK · iOS pilot',
       'evidence':f"{cl['negative']}/{cl['n']} negative reviews ({cl['rate']:.1%}) vs {cleanup['peer_mean']:.1%} peer mean; {cl['themes']['Billing / subscription']} billing keyword flags among negative reviews. Identical-date check contains only {comparable['target_n']} target reviews and is withheld.",
       'hypothesis':'Trial disclosure and perceived pre-purchase value may affect refund and complaint rates. Review selection and acquisition mix could confound the pattern.',
       'owner':'Cleanup monetization + data','next':'Instrument terms exposure, trial eligibility, subscription transitions, refunds and verified recovered space. Test disclosure copy independently from pricing.',
       'metric':'Billing contacts and refunds per started trial','guardrail':'Trial activation, retained subscribers, net revenue and deletion safety','href':'#Cleanup/gb/reviews'},
      {'app':'Learna','rank':3,'title':'Measure real conversational learning quality','confidence':'Exploratory hypothesis','scope':'US + UK pilot; selected Android reviews',
       'evidence':f"Pilot target has {lm['negative']}/{lm['n']} negative reviews ({lm['rate']:.1%}); comparison withheld due to sparse peer samples. Selected Android cards include {counts('Learna','android','Tutor / speech quality')} direct tutor-quality complaint(s).",
       'hypothesis':'Incorrect correction, repetition or interaction design may reduce learning value before users leave.',
       'owner':'Learna applied AI + product + data','next':'Build a fixed speech evaluation set with silence, wrong answers, multilingual accents and normal replies. Pair human ratings with session telemetry.',
       'metric':'Correction agreement; false-positive praise per invalid turn','guardrail':'Response latency, lesson completion, model cost, trial conversion','href':'#Learna/all/experiments'}
    ]
    return {'version':1,'prioritization':'Strength and breadth of public evidence, then feasibility of a targeted validation. Not an estimated revenue impact.', 'items':rows}

if __name__=='__main__':
    load=lambda f:json.loads((ROOT/f).read_text())
    out=build(load('dist/analysis.json'),load('dist/expansion.json'),load('data/semantic_audit.json'))
    (ROOT/'dist/opportunities.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')
