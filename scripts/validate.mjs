import {readFileSync, existsSync} from "node:fs";
import assert from "node:assert/strict";
const files=["dist/index.html","dist/app.js","dist/styles.css","dist/analysis.json"];
files.forEach(f=>assert(existsSync(f),f+" missing"));
const d=JSON.parse(readFileSync("dist/analysis.json","utf8"));
assert(d.groups.length===6);
assert(d.stats.ok===d.stats.pages && d.stats.observations===4479);
for(const g of d.groups){
  assert(g.members.length===4 && g.members.filter(m=>m.codeway).length===1);
  assert(g.sufficient===g.members.every(m=>m.matched.n>=20&&m.fetch_complete));
  assert(g.sufficient?Number.isFinite(g.gap):g.gap===null);
  for(const m of g.members){
    assert(m.matched.negative<=m.matched.n);
    assert(Object.values(m.matched.stars).reduce((a,b)=>a+b,0)===m.matched.n);
  }
}
console.log("Validated deployable research snapshot and static assets.");
