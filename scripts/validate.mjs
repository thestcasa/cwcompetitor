import {readFileSync, existsSync} from "node:fs";
import assert from "node:assert/strict";
const files=["dist/index.html","dist/app.js","dist/styles.css","dist/analysis.json"];
files.forEach(f=>assert(existsSync(f),f+" missing"));
const d=JSON.parse(readFileSync("dist/analysis.json","utf8"));
assert(d.groups.length===9);
assert(d.stats.ok===d.stats.pages && d.stats.observations===4479);
for(const g of d.groups){
  assert(g.members.length===4 && g.members.filter(m=>m.codeway).length===1);
  assert(g.sufficient===g.members.every(m=>m.matched.n>=20&&m.fetch_complete&&(g.country!=="all"||m.adjusted!==null)));
  assert(g.sufficient?Number.isFinite(g.gap):g.gap===null);
  if(g.country==="all"){
    assert(Math.abs(g.market_windows.reduce((s,w)=>s+w.weight,0)-1)<1e-8);
    assert(g.members.every(m=>m.markets.length===2&&m.listing===null));
    assert(g.members.every(m=>m.matched.n===m.markets.reduce((s,x)=>s+x.matched.n,0)));
  }
  for(const m of g.members){
    assert(m.matched.negative<=m.matched.n);
    assert(Object.values(m.matched.stars).reduce((a,b)=>a+b,0)===m.matched.n);
  }
}
console.log("Validated deployable research snapshot and static assets.");

import vm from "node:vm";
const nodes=new Map();
const eventHandlers={};
const checkboxes=["us","gb","de","fr","es","it"].map(value=>({value,checked:false}));
const doc={
  querySelector(id){if(!nodes.has(id))nodes.set(id,{});return nodes.get(id);},
  querySelectorAll(selector){return selector==='input[name="scope-country"]'?checkboxes:selector==='input[name="scope-country"]:checked'?checkboxes.filter(c=>c.checked):[]},
  addEventListener(name,fn){eventHandlers[name]=fn},
};
const sandbox={document:doc,window:{addEventListener(){},scrollTo(){}},location:{hash:""},URL,console};
vm.createContext(sandbox);
vm.runInContext(readFileSync("dist/app.js","utf8").replace(/\binit\(\);\s*$/,""),sandbox);
sandbox.snapshot=d;
vm.runInContext("state.data=snapshot",sandbox);
const expansion=JSON.parse(readFileSync("dist/expansion.json","utf8"));
assert(expansion.cells.length===144 && expansion.stats.apple_listing_count===72 && expansion.stats.play_listing_count===66);
assert(expansion.stats.apple_empty_pages===248 && expansion.stats.eligible_benchmarks===0);
assert(expansion.benchmarks.every(b=>!b.eligible&&b.gap===null));
sandbox.expansion=expansion;vm.runInContext("state.expansion=expansion",sandbox);
const research=JSON.parse(readFileSync("dist/research.json","utf8")),history=JSON.parse(readFileSync("dist/history.json","utf8")),opportunities=JSON.parse(readFileSync("dist/opportunities.json","utf8"));
assert(research.semantic.reports.ios.n===62&&research.semantic.reports.android.n===22);
assert(research.semantic.records.every(r=>!("body" in r)&&!("title" in r)&&r.id.length===24));
assert(research.apple_probe.cells.length===6&&research.apple_probe.recovered_cells===0);
assert(history.distinct_days.length===2&&history.matched_series===24&&history.alert_count===0);
assert(opportunities.items.length===3&&opportunities.items[0].app==="Retake");
sandbox.research=research;sandbox.history=history;sandbox.opportunities=opportunities;
const probe=JSON.parse(readFileSync("dist/coverage_probe.json","utf8"));assert.equal(probe.groups.length,18);assert.equal(probe.groups_with_all_first_pages,0);assert(!probe.published_benchmark);sandbox.probe=probe;
const local=new Map();sandbox.localStorage={getItem:k=>local.get(k)||null,setItem:(k,v)=>local.set(k,v)};
vm.runInContext("state.research=research;state.history=history;state.opportunities=opportunities;state.coverageProbe=probe",sandbox);
const markets=expansion.markets;
const scopes=Array.from({length:63},(_,i)=>markets.filter((_,bit)=>(i+1)&(1<<bit)).join(",")).map(s=>s.split(",").length===6?"all":s);
const products=["Learna","Retake","Cleanup"],platforms=["both","ios","android"];
function routeCheck(route){
 sandbox.location.hash="#"+route;vm.runInContext("setRoute();render()",sandbox);
 const html=nodes.get("#content").innerHTML;
 assert(html.length>600&&!html.includes("undefined")&&!html.includes("NaN"),route);
 return html;
}
let checked=0;
for(const market of scopes)for(const platform of platforms){
 const selected=market==="all"?markets:market.split(",");
 const storeSet=platform==="both"?["ios","android"]:[platform];
 const scopeRoutes=[`portfolio/${market}/${platform}`,...products.flatMap(app=>["overview","competitors","reviews","experiments"].map(tab=>`${app}/${market}/${tab}/${platform}`))];
 for(const route of scopeRoutes){
  const html=routeCheck(route);checked++;
  assert.equal((html.match(/id="scope-market"/g)||[]).length,1,route);
  assert(html.includes('id="scope-platform"')&&html.includes('value="custom"'),route);
  assert(html.includes('aria-label="Custom market selection" hidden'),route);
  assert(!html.includes("<summary>Custom markets</summary>"),route);
  if(!route.includes("/experiments/")){
   assert(html.includes("Review ingestion health"),route);
   const archive=html.includes("Archived written-review evidence");
   if(!route.startsWith("portfolio/"))assert.equal(archive,platform!=="android"&&selected.some(c=>["us","gb"].includes(c)),route);
   if(platform==="android")assert(!html.includes("<th>Contiguous pages</th>"),route);
   else assert(html.includes("Latest probe"),route);
   if(!route.includes("/reviews/")){
    assert(html.includes("Peer-relative listing ratings")&&html.includes("Competitive landscape"),route);
   }
   const exported=vm.runInContext("exportRows()",sandbox);
   assert(exported.length>0,route);
   assert(exported.every(r=>storeSet.includes(r.platform)),route);
   assert(exported.every(r=>r.market.split(",").every(c=>selected.includes(c))),route);
   assert(exported.filter(r=>r.metric_type==="written_review"&&!["us","gb"].includes(r.market)).every(r=>r.status==="no_approved_sample"&&r.negative_share==null),route);
  }
 }
}
console.log("Validated "+checked+" cross-market product/portfolio route and export combinations.");
// Product-first homepage disclosures and evidence must respect every active market/store scope.
const shell=readFileSync("dist/index.html","utf8");
assert(shell.includes('<details class="nav-research" id="research-nav">'));
assert(!shell.includes('data-page="opportunities"'));
for(const market of scopes)for(const platform of platforms){
 const selected=market==="all"?markets:market.split(",");
 const html=routeCheck(`portfolio/${market}/${platform}`);
 assert(html.includes("<h2>Product opportunities</h2>"));
 assert(html.indexOf("<h2>Product opportunities</h2>")<html.indexOf("Verified listing cells"));
 assert.equal(nodes.get("#scope-summary").textContent,`${platform==="both"?"iOS + Android":platform==="ios"?"iOS":"Android"} · ${selected.length} market${selected.length===1?"":"s"}`);
 assert.equal((html.match(/class="merged-opportunity"/g)||[]).length,3);
 assert.equal((html.match(/class="merged-opportunity"[^>]* open/g)||[]).length,0);
 assert.equal((html.match(/<details class="panel evidence-disclosure">/g)||[]).length,4);
 assert(!html.includes('<details class="panel evidence-disclosure" open>'));
 const cleanup=vm.runInContext('productInsight("Cleanup")',sandbox);
 const retake=vm.runInContext('productInsight("Retake")',sandbox);
 const hasUK=platform!=="android"&&selected.includes("gb");
 assert.equal(cleanup.source,hasUK?"uk-ios-archive":"listing");
 assert.equal(html.includes("UK iOS archive (Dec 18):"),hasUK);
 if(hasUK){
  const g=d.groups.find(g=>g.name==="Cleanup"&&g.country==="gb"),m=g.members.find(m=>m.codeway).matched;
  assert(cleanup.signal.includes((g.gap*100).toFixed(1)+" pp"));
  assert(cleanup.signal.includes(m.themes["Billing / subscription"]+"/"+m.negative));
  assert.equal(cleanup.country,"gb");assert.equal(cleanup.platform,"ios");
 }
 if(platform!=="both")assert(!retake.signal.includes("weaker than iOS"));
 if(platform==="both"){
  const rows=expansion.listing_benchmarks.filter(b=>b.name==="Retake"&&selected.includes(b.country));
  const worse=rows.filter(b=>b.android.gap<b.ios.gap).length;
  if(retake.signal.includes("weaker than iOS"))assert(retake.signal.includes(worse+"/"+selected.length));
 }
}
let opened=routeCheck("Retake/all/competitors/both");
assert(opened.includes('<details class="panel evidence-disclosure" open><summary class="panel-head"><div><h2>Peer-relative listing ratings'));
opened=routeCheck("Cleanup/gb/reviews/ios");
assert(opened.includes('<details class="panel evidence-disclosure" open><summary class="panel-head"><div><h2>Written-review benchmark'));
nodes.get("#research-nav").open=false;routeCheck("monitor/all/both");
assert.equal(nodes.get("#research-nav").open,true);
console.log("Validated 189 scoped homepage insight sets, disclosure defaults and research navigation.");

const legacy=["all",...markets].flatMap(m=>platforms.flatMap(p=>["all",...products].map(a=>`markets/${m}/${p}/${a}`)));
for(const route of legacy){const html=routeCheck(route);assert(html.includes("Competitive landscape"),route)}
console.log("Validated "+legacy.length+" legacy explorer routes.");
routeCheck("portfolio/all/both");
const actual=vm.runInContext('listingSummary("Retake","android")',sandbox);
const expected=expansion.listing_benchmarks.filter(b=>b.name==="Retake").reduce((n,b)=>n+b.android.gap,0)/6;
assert.equal(actual.covered,6);assert(Math.abs(actual.gap-expected)<1e-12);
vm.runInContext('state.expansion.listing_benchmarks.find(b=>b.name==="Retake"&&b.country==="us").android.gap=null',sandbox);
assert.equal(vm.runInContext('listingSummary("Retake","android").gap',sandbox),null);
vm.runInContext('state.expansion.listing_benchmarks.find(b=>b.name==="Retake"&&b.country==="us").android.gap='+expansion.listing_benchmarks.find(b=>b.name==="Retake"&&b.country==="us").android.gap,sandbox);
// restore the value mutated above from the original on-disk input
vm.runInContext('state.expansion.listing_benchmarks.find(b=>b.name==="Retake"&&b.country==="us").android.gap='+JSON.parse(readFileSync("dist/expansion.json","utf8")).listing_benchmarks.find(b=>b.name==="Retake"&&b.country==="us").android.gap,sandbox);
assert.equal(vm.runInContext('pilotScope()',sandbox),"all");
routeCheck("Retake/de,fr/reviews/ios");assert.equal(vm.runInContext("group()",sandbox),null);
routeCheck("Retake/us,de/overview/both");assert.equal(vm.runInContext("group().country",sandbox),"us");
assert(nodes.get("#content").innerHTML.includes("Historical subset only"));
eventHandlers.change({target:{id:"scope-market",dataset:{},value:"it"}});
assert.equal(sandbox.location.hash,"#Retake/it/overview/both");
assert.equal(vm.runInContext("state.country",sandbox),"it");
eventHandlers.change({target:{id:"scope-platform",dataset:{},value:"android"}});
assert.equal(sandbox.location.hash,"#Retake/it/overview/android");
assert.equal(vm.runInContext("state.platform",sandbox),"android");
// Custom selection is a mode of the same drop-down, not an independent country filter.
const clickId=id=>eventHandlers.click({target:{closest:selector=>selector==="button"?{id,dataset:{}}:null}});
eventHandlers.change({target:{id:"scope-market",dataset:{},value:"custom"}});
assert.equal(nodes.get("#scope-custom-panel").hidden,false);
assert.equal(sandbox.location.hash,"#Retake/it/overview/android");
assert.deepEqual(checkboxes.filter(c=>c.checked).map(c=>c.value),["it"]);
clickId("scope-clear");
clickId("scope-apply");assert.equal(nodes.get("#scope-error").textContent,"Select at least one market.");
checkboxes.find(c=>c.value==="us").checked=true;
checkboxes.find(c=>c.value==="de").checked=true;
clickId("scope-apply");
assert.equal(sandbox.location.hash,"#Retake/us,de/overview/android");
eventHandlers.change({target:{id:"scope-market",dataset:{},value:"custom"}});
clickId("scope-cancel");
assert.equal(nodes.get("#scope-custom-panel").hidden,true);
assert.equal(nodes.get("#scope-market").value,"us,de");
assert.equal(sandbox.location.hash,"#Retake/us,de/overview/android");
eventHandlers.change({target:{id:"scope-market",dataset:{},value:"all"}});
assert.equal(sandbox.location.hash,"#Retake/all/overview/android");
console.log("Validated single country selector, custom selection, empty selection, cancel and preserved platform.");
const labRoutes=["lab/Learna","lab/Retake","lab/Cleanup"];
for(const route of labRoutes)routeCheck(route);
assert(nodes.get("#content").innerHTML.includes("0 / 16"));
eventHandlers.change({target:{id:"",dataset:{labKey:"Cleanup|Cleanup|0",labField:"status"},value:"pass"}});
assert(nodes.get("#content").innerHTML.includes("1 / 16"));
assert(JSON.parse(local.get("qi-lab-v1"))["Cleanup|Cleanup|0"].status==="pass");
for(const m of ["all",...markets,"de,fr"])for(const p of platforms){
 const h=routeCheck(`classification/${m}/${p}/all`);
 if(p==="android"&&m!=="all"){assert(h.includes("Android country attribution unavailable"));assert(h.includes("0 selected annotations"))}
 routeCheck(`monitor/${m}/${p}/all`);
 const merged=routeCheck(`opportunities/${m}/${p}`);
 assert(merged.includes("<h2>Product opportunities</h2>"));
 assert.equal((merged.match(/class="merged-opportunity"[^>]* open/g)||[]).length,3);
}
const focusedOpportunity=routeCheck("opportunities/all/both/Retake");
assert(focusedOpportunity.includes('id="opportunity-Retake" open'));
assert.equal((focusedOpportunity.match(/class="merged-opportunity"[^>]* open/g)||[]).length,1);
routeCheck("methodology");
console.log("Validated scoped research pages, lab persistence and benchmark eligibility.");
