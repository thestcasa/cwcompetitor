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
const doc={
  querySelector(id){if(!nodes.has(id))nodes.set(id,{});return nodes.get(id);},
  querySelectorAll(){return []},
  addEventListener(name,fn){eventHandlers[name]=fn},
};
const sandbox={document:doc,window:{addEventListener(){},scrollTo(){}},location:{hash:""},URL,console};
vm.createContext(sandbox);
vm.runInContext(readFileSync("dist/app.js","utf8").replace(/\binit\(\);\s*$/,""),sandbox);
sandbox.snapshot=d;
vm.runInContext("state.data=snapshot",sandbox);
const routes=["portfolio/all","portfolio/us","portfolio/gb","methodology",
  ...["Learna","Retake","Cleanup"].flatMap(app=>["all","us","gb"].flatMap(market=>["overview","competitors","reviews","experiments"].map(tab=>[app,market,tab].join("/"))))];
for(const route of routes){
  sandbox.location.hash="#"+route;
  vm.runInContext("setRoute();render()",sandbox);
  const html=nodes.get("#content").innerHTML;
  assert(html.length>100 && !html.includes("undefined") && !html.includes("NaN"),route);
  if(route!=="methodology")for(const market of ["all","us","gb"])assert(html.includes('data-market="'+market+'"'),route);
  if(route.includes("/all/") && /overview|competitors/.test(route))assert(html.includes("Market breakdown"),route);
  if(route.startsWith("portfolio/"))assert(html.includes("Market signal matrix"),route);
  if(/overview|competitors|reviews/.test(route)&&route.includes("/"))assert(html.includes("Competitive friction matrix"),route);
  if(route.endsWith("experiments"))assert(html.includes("Hands-on comparison protocol"),route);
  if(route==="methodology")assert(html.includes("Classification quality check"),route);
}
console.log("Validated "+routes.length+" portfolio, product and methodology routes.");
const expansion=JSON.parse(readFileSync("dist/expansion.json","utf8"));
assert(expansion.cells.length===144 && expansion.stats.apple_listing_count===72 && expansion.stats.play_listing_count===66);
assert(expansion.stats.apple_empty_pages===248 && expansion.stats.eligible_benchmarks===0);
assert(expansion.benchmarks.every(b=>!b.eligible&&b.gap===null));
sandbox.expansion=expansion;vm.runInContext("state.expansion=expansion",sandbox);
const explorerRoutes=["all",...expansion.markets].flatMap(m=>["both","ios","android"].flatMap(p=>["all","Learna","Retake","Cleanup"].map(a=>`markets/${m}/${p}/${a}`)));
for(const route of explorerRoutes){
  sandbox.location.hash="#"+route;vm.runInContext("setRoute();render()",sandbox);const html=nodes.get("#content").innerHTML;
  assert(html.includes("Market & platform explorer")&&html.includes("Competitive landscape")&&html.includes("Peer-relative listing ratings")&&html.includes("Review ingestion health"),route);
  assert(!html.includes("undefined")&&!html.includes("NaN"),route);
  const [,market,platform,product]=route.split("/");
  if(platform==="android")assert(!html.includes("<th>Contiguous pages</th>"),route);
  if(platform==="ios")assert(!html.includes("visible selected-review card appearances"),route);
  if(product==="Retake"&&platform==="both")assert(html.includes("Retake: lower Android listing rating"),route);
}
console.log("Validated "+explorerRoutes.length+" market explorer routes.");
