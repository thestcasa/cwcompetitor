const APP_META = {
  Learna: {
    id:"6478287397", vertical:"Learna · Language learning", model:"Frontier model orchestration",
    profile:"Adaptive conversational tutoring powered by multiple frontier models. The business value depends on useful correction, low latency and a tutor users trust.",
    caseTitle:"Voice quality is a business metric", caseText:"ElevenLabs reported that a production A/B test against the previous TTS system lifted trial conversion by 9% and LTV by 11%. This is partner-reported, not independently replicated.",
    source:"https://elevenlabs.io/blog/codeway", sourceName:"ElevenLabs case study · Feb 2026",
    hypothesis:"Does the tutor reward low-information or invalid speech turns?",
    experiment:"Build a curated multilingual evaluation set with silence, noise, wrong answers and valid replies; evaluate correction accuracy and responsiveness by model and app version. Use randomized rollout where feasible.",
    metric:"False-positive praise / invalid speech turns; correction agreement with human-rated reference answers",
    guardrail:"Time to first tutor response, session completion, trial conversion and inference cost per completed lesson",
    events:"speech_turn_received → speech_validated → tutor_feedback → lesson_completed",
    question:"How does the team connect a measurable component of tutor quality to the company’s LTV objective without optimizing for engagement at the expense of learning?"
  },
  Retake: {
    id:"6466298983", vertical:"Wishlabs · AI creativity", model:"In-house image model",
    profile:"Identity-preserving photo generation and editing. The product differentiates itself on whether the output still looks like the person, not only on rendering quality.",
    caseTitle:"Identity is the hard part", caseText:"Codeway's product meetup describes an identity-focused photo experience with more than 150M downloads, using a proprietary adapted image model rather than a generic API.",
    source:"https://www.codeway.co/productmeetup", sourceName:"Codeway Product Meetup · Oct 2026",
    hypothesis:"Do less identity-preserving outputs drive repeated generations and abandonment?",
    experiment:"Compare acceptance and regeneration by model variant, input conditions and app version. Use a blinded, consented evaluation dataset and a randomized model rollout.",
    metric:"Accepted output rate, regenerate-before-accept count, identity similarity calibrated with human judgments",
    guardrail:"Generation latency, compute cost per accepted output, refunds and privacy protections",
    events:"generation_requested → generation_completed → output_accepted / regenerated",
    question:"How does HQ let teams compare model quality and inference economics when different AI products use fundamentally different output-success definitions?"
  },
  Cleanup: {
    id:"1510944943", vertical:"Catalyst Apps · Utilities", model:"Utility-first experience",
    profile:"Storage recovery through finding duplicate and similar media, screenshots and large files. The value is visible reclaimed space and confidence in keeping important photos.",
    caseTitle:"Growth depends on attribution quality", caseText:"Codeway reported 18% lower cost per install and 1.8× acquisition volume at maintained cost per purchase after moving Cleanup to unified Snapchat attribution.",
    source:"https://www.codeway.co/blog/what-unified-attribution-changed-about-scaling-cleanup", sourceName:"Codeway blog · Jul 2026",
    hypothesis:"Does comprehension of subscription terms and value realization drive billing complaints?",
    experiment:"First randomize clearer paywall wording while holding pricing and preview constant. Then separately test the storage-recovery preview. Segment by market and acquisition channel.",
    metric:"Billing-related contacts and refund requests per paid trial; time to first verified storage recovery",
    guardrail:"Trial conversion, retained subscribers, net revenue and deletion safety",
    events:"scan_completed → cleanup_previewed → paywall_viewed → purchase → cleanup_completed / refund",
    question:"Can the shared data layer connect paywall variants, attribution, refund events and actual storage recovery to distinguish acquisition mix from product friction?"
  }
};
const PEER_PROFILE = {
  Praktika:"Avatar-led conversation, personalized lessons and real-time feedback.",
  Speak:"Speaking-first curriculum with guided practice and AI assessment.",
  Loora:"English-focused conversation coaching with continuous feedback.",
  FaceApp:"Photorealistic face filters and quick retouching.",
  Remini:"AI photo enhancement, restoration and portrait generation.",
  Facetune:"Detailed retouching plus AI-assisted photo editing.",
  "Cleaner Kit":"Duplicate detection, swipe sorting and media compression.",
  "Clever Cleaner":"Photo cleanup and storage recovery.",
  Swipewipe:"Manual camera-roll organization through swiping."
};
const SOURCES = [
  ["Codeway organizational structure","https://www.codeway.co/blog/six-companies-one-hq","Six product verticals share engineering, data and operational capabilities."],
  ["Codeway shared data platform","https://www.codeway.co/blog/six-weeks-to-a-launch-the-platform-underneath","Company-reported scale: about 6 TB of user-event data per day; SDK, Dataflow, BigQuery and Looker."],
  ["Learna voice experiment","https://elevenlabs.io/blog/codeway","Partner-reported production A/B results: +9% trial conversion, +11% LTV."],
  ["Retake and Learna product strategies","https://www.codeway.co/productmeetup","Product meetup on model orchestration and identity-focused generation."],
  ["Cleanup attribution experiment","https://www.codeway.co/blog/what-unified-attribution-changed-about-scaling-cleanup","Company-reported –18% CPI and 1.8× volume at stable purchase cost."],
  ["Apple lookup metadata","https://performance-partners.apple.com/search-api","Public listing rating, rating count, app version and release date."],
  ["Apple review feed (example)","https://itunes.apple.com/us/rss/customerreviews/page=1/id=6478287397/sortby=mostrecent/json","The most-recent written reviews, not the population of app users."]
];
const ICONS=new Set(["6478287397","6466298983","1510944943","1624701477","1286609883","1552708303","1180884341","1470373330","1149994032","1194582243"]);
const $=s=>document.querySelector(s);
const e=v=>String(v??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;");
const safeURL=(v)=>{try {const u=new URL(v);return u.protocol==="https:"?e(u.href):"#";}catch{return "#";}};
const pct=v=>v==null?"—":(v*100).toFixed(1)+"%";
const pp=v=>v==null?"Withheld":(v>0?"+":"")+(v*100).toFixed(1)+" pp";
const num=v=>v==null?"—":Number(v).toLocaleString("en-US");
const isoShort=d=>d?new Date(d+"T00:00:00Z").toLocaleDateString("en-US",{month:"short",day:"numeric",timeZone:"UTC"}):"—";
const marketName=c=>c==="all"?"US + UK":EXP_LABELS[c]||c;
const windowText=g=>g.country==="all"?g.market_windows.map(w=>marketName(w.country)+": "+(w.start?isoShort(w.start)+"–"+isoShort(w.end):"No valid window")).join(" · "):g.window_start?isoShort(g.window_start)+" – "+isoShort(g.window_end)+", "+g.window_end.slice(0,4):"No valid common window";
const isOverall=g=>g.country==="all";
const benchmarkMetric=(m,g)=>isOverall(g)?m.adjusted:m.matched;
const baselineLabel=g=>isOverall(g)?"Market-adjusted peer mean":"Equal-weight peer mean";
const marketWeights=g=>g.market_windows.map(w=>marketName(w.country)+" "+pct(w.weight)).join(" · ");
const listingValue=(m,g,key)=>isOverall(g)?m.markets.map(x=>marketName(x.country)+" "+(key==="rating"?x.listing?.rating?.toFixed(2)??"—":num(x.listing?.rating_count))).join(" / "):key==="rating"?m.listing?.rating?.toFixed(2)??"—":num(m.listing?.rating_count);
const listingLinks=(m,g)=>isOverall(g)?m.markets.map(x=>x.listing?.url?link(x.listing.url,marketName(x.country)):"").join(" · "):m.listing?.url?link(m.listing.url,"App Store"):"—";
const target=g=>g.members.find(m=>m.codeway);
const state={data:null, expansion:null, platform:"both", research:null, history:null, opportunities:null, opportunityAnchor:null, histApp:"all", semanticApp:"all", labApp:"Learna", coverageProbe:null, page:"portfolio", app:"Learna", country:"all", tab:"overview", reviewApp:"target", theme:"all", search:""};
const groups=()=>state.data.groups;
const group=()=>{const scope=pilotScope();return scope?groups().find(g=>g.name===state.app&&g.country===scope):null;};
const icon=m=>ICONS.has(m.id)?`<img class="app-icon" src="assets/icons/${e(m.id)}.jpg" alt="" width="38" height="38">`:`<span class="app-icon icon-fallback" aria-hidden="true">${e(m.name.slice(0,1))}</span>`;
const status=g=>g.sufficient?(g.sparse?`<span class="status limited">Sparse market sample</span>`:`<span class="status">Benchmark eligible</span>`):`<span class="status limited">Insufficient sample</span>`;
const link=(url,label)=>`<a class="text-link" href="${safeURL(url)}" target="_blank" rel="noopener noreferrer">${e(label)}</a>`;
const stylePct=v=>Math.min(100,Math.max(0,Number(v)||0)).toFixed(3);
function panel(title,subtitle,body,extra=""){return `<section class="panel"><div class="panel-head"><div><h2>${e(title)}</h2>${subtitle?`<p class="sub">${e(subtitle)}</p>`:""}</div>${extra}</div>${body}</section>`;}
// Native disclosures keep secondary evidence available without competing with the decision layer.
function foldPanel(title,subtitle,body,open=false){
 return `<details class="panel evidence-disclosure"${open?" open":""}><summary class="panel-head"><div><h2>${e(title)}</h2>${subtitle?`<p class="sub">${e(subtitle)}</p>`:""}</div><span class="disclosure-chevron" aria-hidden="true"></span></summary>${body}</details>`;
}
function metric(label,value,detail,cls=""){return `<div class="metric"><div class="metric-label">${e(label)}</div><div class="metric-value ${cls}">${e(value)}</div><div class="metric-detail">${e(detail)}</div></div>`;}
function conclusion(g){
  const t=target(g), m=t.matched, billing=m.themes["Billing / subscription"]||0;
  if(!g.sufficient) {
    const low=g.members.filter(x=>x.matched.n<20).map(x=>x.name+" ("+x.matched.n+")").join(", ")||"One or more incomplete market strata";
    if(m.n<20)return {title:"Not enough written reviews to compare",detail:`Only ${m.n} ${g.name} reviews fall in the common window. ${low} are below the 20-review threshold. Treat all observed rates as descriptive only.`,tone:"warn"};
    return {title:`${pct(m.rate)} negative written reviews, but no defensible peer ranking`,detail:`${m.negative} of ${m.n} ${g.name} reviews fell at 1–2 stars. ${low} fall below the minimum sample threshold, so the peer mean is withheld.`,tone:"warn"};
  }
  if(g.gap>.05)return {title:`${g.name} has a ${pp(g.gap)} negative-review gap`,detail:`${pct(m.rate)} of its matched written reviews were 1–2 stars vs ${pct(g.peer_mean)} across the three equally weighted ${isOverall(g)?"market-adjusted ":""}peers. ${billing} of ${m.negative} negative reviews mentioned billing keywords. This is a signal to investigate, not proof of cause.`,tone:"alert"};
  if(g.gap<-.05)return {title:`${g.name} has ${Math.abs(g.gap*100).toFixed(1)} pp fewer negative reviews than the peer mean`,detail:`The matched sample is ${pct(m.rate)} negative vs a ${pct(g.peer_mean)} ${isOverall(g)?"market-adjusted ":""}peer mean. This does not establish a causal or population-wide quality advantage.`,tone:""};
  return {title:"The observed gap is small",detail:`${g.name}: ${pct(m.rate)} negative; ${baselineLabel(g)}: ${pct(g.peer_mean)} (${pp(g.gap)}). Examine individual peers and confidence intervals before treating this as a material difference.`,tone:""};
}
function insight(g){const c=conclusion(g);return `<section class="insight ${c.tone}"><div><h2>${e(c.title)}</h2><p>${e(c.detail)}</p></div>${status(g)}</section>`;}
function nameCell(m){return `<div class="name-cell">${icon(m)}<div>${e(m.name)}${m.codeway?" <small> · target</small>":""}</div></div>`;}
function peerTable(g,includeProfile=false){
  const overall=isOverall(g);
  return `<div class="table-scroll"><table><thead><tr><th>Application</th>${includeProfile?"<th>Positioning</th>":""}<th class="num">Listing rating</th><th class="num">Ratings</th><th class="num">Matched n</th><th class="num">1–2 star</th><th class="num">${overall?"Pooled share":"Share"}</th>${overall?'<th class="num">Adjusted share</th>':""}<th>Source</th></tr></thead><tbody>${g.members.map(m=>`<tr class="${m.codeway?"target-row":""}"><td>${nameCell(m)}</td>${includeProfile?`<td style="white-space:normal;min-width:170px;max-width:245px">${e(m.codeway?APP_META[m.name].model:PEER_PROFILE[m.name]??"Selected category peer")}</td>`:""}<td class="num">${e(listingValue(m,g,"rating"))}</td><td class="num">${e(listingValue(m,g,"rating_count"))}</td><td class="num">${num(m.matched.n)}${m.matched.n<20?" <small>low</small>":""}</td><td class="num">${g.sufficient||m.codeway?num(m.matched.negative):"—"}</td><td class="num">${g.sufficient||m.codeway?pct(m.matched.rate):"—"}</td>${overall?`<td class="num">${g.sufficient||m.codeway?pct(m.adjusted?.rate):"—"}</td>`:""}<td>${listingLinks(m,g)}</td></tr>`).join("")}</tbody></table></div><div class="meta-note">${overall?"Listing ratings are historical and remain separate by country. Pooled share uses actual counts; adjusted share uses the target’s market mix ("+marketWeights(g)+").":"Listing ratings are historical store aggregates."} Written reviews use the matched dates: ${e(windowText(g))}. Peer rates are withheld if coverage is incomplete or minimum sample rules fail.</div>`;
}
function chart(g){
  const overall=isOverall(g);
  if(!g.sufficient)return `<div class="empty">The benchmark is withheld. All four apps need at least 20 ${overall?"pooled ":""}matched reviews${overall?", with observations in both markets":""} and complete coverage.</div><div class="theme-list">${g.members.map(m=>`<div class="theme-line"><header><span class="bar-label">${icon(m)}<span>${e(m.name)}</span></span><small>${num(m.matched.n)} / 20 required</small></header><div class="mini-track ${m.matched.n<20?"gray":""}"><b style="width:${stylePct(m.matched.n/20*100)}%"></b></div></div>`).join("")}</div>`;
  return `<div class="chart"><div class="chart-axis"><span></span><div class="ticks"><span>0%</span><span>25%</span><span>50%</span><span>75%</span><span>100%</span></div><span></span></div>${g.members.map(m=>{const b=benchmarkMetric(m,g);return `<div class="bar-row ${m.codeway?"target":""}"><div class="bar-label">${icon(m)}<span>${e(m.name)}</span></div><div class="bar-track" aria-label="${e(pct(b.rate))}; approximate 95% interval ${pct(b.ci[0])} to ${pct(b.ci[1])}"><div class="bar-fill" style="width:${stylePct(b.rate*100)}%"></div><div class="ci" style="left:${stylePct(b.ci[0]*100)}%;width:${stylePct((b.ci[1]-b.ci[0])*100)}%"></div></div><div class="bar-val">${pct(b.rate)}<small>n = ${m.matched.n}</small></div></div>`;}).join("")}</div><div class="chart-note">${overall?"Market-adjusted rates at the target mix ("+marketWeights(g)+"). Marks are conservative, approximate 95% bounds combining market-level Wilson intervals.":"Horizontal marks: descriptive Wilson intervals (95%)."} They do not correct review-selection bias. Peer mean: ${pct(g.peer_mean)}, equal weight per product.</div>${g.sparse?'<div class="meta-note">Caution: at least one app has fewer than 20 reviews in a constituent market. The pooled result is directional, not a reliable country-specific ranking.</div>':""}`;
}
function marketBreakdown(g){
  if(!isOverall(g))return "";
  const parts=g.market_windows.map(w=>({w,part:groups().find(x=>x.name===g.name&&x.country===w.country)}));
  return foldPanel("Market breakdown","See the underlying storefront samples before interpreting the combined benchmark.",`<div class="table-scroll"><table><thead><tr><th>Market</th><th>Matched window</th><th class="num">Target n</th><th class="num">Target mix</th><th class="num">Target negative</th><th class="num">Peer mean</th><th class="num">Gap</th></tr></thead><tbody>${parts.map(({w,part})=>`<tr><td><button class="market-link" data-market="${w.country}">${marketName(w.country)}</button></td><td>${e(windowText(part))}</td><td class="num">${target(part).matched.n}</td><td class="num">${pct(w.weight)}</td><td class="num">${pct(target(part).matched.rate)}</td><td class="num">${pct(part.peer_mean)}</td><td class="num ${part.gap==null?"withheld":part.gap>0?"bad":"good"}">${pp(part.gap)}</td></tr>`).join("")}</tbody></table></div><div class="meta-note">Each market retains its own matched date window. Single-market benchmarks require 20 reviews for every app; the overall comparison requires 20 pooled per app and nonempty complete strata.</div>`);
}
function themes(t){
  const m=t.matched, items=Object.entries(m.themes).sort((a,b)=>b[1]-a[1]);if(m.unclassified)items.push(["No keyword match",m.unclassified]);
  return items.length?`<div class="theme-list">${items.map(([name,count])=>`<div class="theme-line"><header><span>${e(name)}</span><small>${count} / ${m.negative} · ${pct(count/m.negative)}</small></header><div class="mini-track ${name==="No keyword match"?"gray":""}"><b style="width:${stylePct(count/m.negative*100)}%"></b></div></div>`).join("")}</div><div class="chart-note">Themes can overlap and are keyword indicators, not diagnosed root causes.</div>`:`<p class="empty">No classified negative reviews in this window.</p>`;
}
function starDistribution(t){return `<div class="dist-bars">${[5,4,3,2,1].map(s=>{const n=t.matched.stars?.[s]||0;return `<div class="dist-row ${s<=2?"negative":""}"><span>${s} ★</span><div class="mini-track"><b style="width:${stylePct(t.matched.n?n/t.matched.n*100:0)}%"></b></div><span style="text-align:right">${n}</span></div>`;}).join("")}</div>`;}
function versions(t){
  return `<div class="table-scroll"><table><thead><tr><th>Version</th><th class="num">Reviews</th><th class="num">Negative</th><th class="num">Share</th><th class="num">95% interval</th></tr></thead><tbody>${t.versions.length?t.versions.slice(0,8).map(v=>`<tr><td>v${e(v.version)}</td><td class="num">${v.n}</td><td class="num">${v.negative}</td><td class="num">${pct(v.rate)}</td><td class="num">${v.ci?pct(v.ci[0])+" – "+pct(v.ci[1]):"—"}</td></tr>`).join(""):`<tr><td colspan="5">No version data in the last 30 days.</td></tr>`}</tbody></table></div><div class="meta-note">Trailing 30-day fetched sample rather than the matched competitor window. Sparse versions are descriptive. No release-causality claim.</div>`;
}
function profile(g){
  const a=APP_META[g.name];return panel("Product strategy",a.model,`<div class="product-profile"><p>${e(a.profile)}</p><h3>${e(a.caseTitle)}</h3><p>${e(a.caseText)}</p><p class="source">${link(a.source,a.sourceName)}</p></div>`);
}
function portfolio(){
 const products=Object.keys(APP_META), markets=selectedMarkets();
 return pageHead("Portfolio intelligence","Compare three products and their peers across the selected storefronts and platforms.")+
 scopeControls()+listingOverview(products,true)+reviewPortfolio(products)+
 '<div class="section-gap">'+listingDetails(products)+'</div>'+
 '<div class="section-gap">'+coveragePanel(products)+'</div>';
}
function friction(g){
  const labels=Object.keys(target(g).friction||{});
  return foldPanel("Competitive friction matrix", "Negative reviews mentioning each theme, divided by ALL matched written reviews",`<div class="matrix-wrap"><table class="matrix friction"><thead><tr><th>Issue</th>${g.members.map(m=>`<th>${nameCell(m)}<small>n = ${m.matched.n}</small></th>`).join("")}</tr></thead><tbody>${labels.map(label=>`<tr><th>${e(label)}</th>${g.members.map(m=>{const x=m.friction[label],valid=g.sufficient||m.codeway,rate=valid?x.rate:null;return `<td><div class="friction-cell" style="--intensity:${stylePct((rate??0)*100)}%"><strong>${pct(rate)}</strong><small>${valid?x.count+" / "+m.matched.n:"Withheld"}</small></div></td>`}).join("")}</tr>`).join("")}</tbody></table></div><div class="meta-note">${isOverall(g)?"Rates use the target’s market weights; displayed counts are pooled and may not divide to the adjusted rate. ":""}Themes overlap. Keyword incidence is not a diagnosis and a zero does not establish absence. Sparse/insufficient peer benchmarks are flagged or withheld.</div>`,state.tab==="reviews");
}
function robustness(g){
  const x=g.diagnostics;
  return foldPanel("Benchmark reliability","Sensitivity to sampling uncertainty and competitor selection",x?`<div class="robustness"><div class="robust-summary"><span>Observed gap</span><strong class="${g.gap>0?"bad":"good"}">${pp(g.gap)}</strong><span>Conservative joint bounds</span><strong>${pp(x.gap_bounds[0])} to ${pp(x.gap_bounds[1])}</strong><p>${x.gap_bounds[0]<=0&&x.gap_bounds[1]>=0?"Bounds include zero. Treat direction as uncertain.":"Bounds exclude zero under the fixed-weight sampling model; review selection bias still applies."}</p></div><div><h3>Leave one competitor out</h3>${x.leave_one_out.map(a=>`<div class="robust-row"><span>Without ${e(a.excluded)}</span><b class="${a.gap>0?"bad":"good"}">${pp(a.gap)}</b></div>`).join("")}</div></div><div class="meta-note">Bonferroni-adjusted Wilson bounds across all app/market cells, combined conservatively for the difference; approximately 95% joint coverage conditional on the sampling model. Fixed observed market weights. Not a causal or population confidence interval.</div>`:`<div class="empty">Peer comparison withheld; sensitivity estimates are not available.</div>`);
}
function commonDates(g){
  const w=g.common_window;if(!w)return "";
  return foldPanel("Same-date market sensitivity",isoShort(w.start)+" – "+isoShort(w.end)+" · both storefronts",`<div class="matrix-wrap"><table class="matrix"><thead><tr><th>Market</th><th>Target n</th><th>Target negative</th><th>Peer mean</th><th>Gap</th></tr></thead><tbody>${w.markets.map(m=>`<tr><th>${marketName(m.country)}</th><td>${m.target_n}</td><td>${pct(m.target_rate)}</td><td>${pct(m.peer_mean)}</td><td class="${m.gap==null?"withheld":m.gap>0?"bad":"good"}">${pp(m.gap)}</td></tr>`).join("")}</tbody></table></div><div class="meta-note">${w.markets.every(m=>m.sufficient)?"Identical dates remove the window-duration difference but not acquisition, release or review-selection effects.":"At least one market lacks enough reviews on identical dates; the apparent geography difference cannot be isolated with this pilot."}</div>`);
}
function timeline(g){
  const t=target(g), byDate=new Map(t.daily.map(d=>[d.date,d]));
  const first=isOverall(g)?g.market_windows.map(w=>w.start).filter(Boolean).sort()[0]:g.window_start;
  const daily=[];if(first){for(let date=new Date(first+"T00:00:00Z");date<=new Date(g.window_end+"T00:00:00Z");date.setUTCDate(date.getUTCDate()+1)){const key=date.toISOString().slice(0,10);daily.push(byDate.get(key)||{date:key,n:0,negative:0});}}
  const max=Math.max(1,...daily.map(d=>d.n));
  return panel("Review-date timeline","Matched historical review observations · not repeated ingestion runs",`<div class="timeline"><div class="timeline-bars">${daily.map(d=>`<div class="day" title="${e(d.date)}: ${d.negative} negative / ${d.n} reviews"><div class="day-total" style="height:${stylePct(d.n/max*100)}%"><div style="height:${stylePct(d.n?d.negative/d.n*100:0)}%"></div></div></div>`).join("")}</div><div class="timeline-axis"><span>${daily.length?isoShort(daily[0].date):"—"}</span><span>${daily.length?isoShort(daily.at(-1).date):"—"}</span></div><div class="timeline-legend"><span>■ All reviews</span><span>■ 1–2 star reviews</span></div></div><div class="meta-note">Zero-height bars indicate no captured reviews on that date, not necessarily zero actual reviews. ${isOverall(g)?"The combined sample may include only one market on earlier dates. ":""}Daily volume is feed coverage, not total traffic. Future repeated ingestions are needed for change detection.</div>`);
}
function validationAudit(){
  const a=state.data.classification_audit,h=a?.sets.held_out;if(!h)return "";
  return panel("Classification quality check","Billing / subscription only · AI-assisted, not human-validated",`<div class="audit-grid">${["v1","v2"].map(v=>`<div><h3>${v==="v1"?"Original rules":"Refined rules"}</h3><div class="audit-metrics"><div><strong>${pct(h.metrics[v].precision)}</strong><small>Precision</small></div><div><strong>${pct(h.metrics[v].recall)}</strong><small>Recall</small></div></div><p class="sub">${h.metrics[v].tp} true positives · ${h.metrics[v].fp} false positives · ${h.metrics[v].fn} missed</p></div>`).join("")}</div><div class="meta-note">Held-out set: ${h.n} disjoint negative reviews, sampled across categories and markets after ${a.sets.development.n} development examples. One AI-assisted semantic annotator; not a human gold standard or validation of other themes. Low recall remains a limitation. ${link("https://github.com/thestcasa/cwcompetitor/blob/main/data/classification_audit.json","Audit counts and labels")}</div>`);
}
const WALKTHROUGH={
  Learna:["Complete onboarding with a beginner learning goal.","Attempt a first conversation with correct speech, silence and an incorrect reply.","Observe speech turn latency, correction usefulness and ability to continue hands-free.","Compare trial terms and access to the first lesson."],
  Retake:["Complete onboarding using a consented test photo only.","Generate a portrait with similar lighting and input quality across peers.","Record acceptance, identity preservation, regeneration attempts and wait time.","Compare what is available before subscribing and inspect the deletion flow."],
  Cleanup:["Use a separate test photo library with known duplicates; never delete personal originals.","Run scan and inspect the preview of suggested deletions.","Record duplicate detection, recoverable space and false-positive selections.","Compare paywall timing, trial and cancellation disclosure before any purchase."]
};
function walkthrough(g){
  return panel("Hands-on comparison protocol","Proposed controlled test · not executed",`<div class="product-profile"><p>Use the same task on ${g.members.map(m=>e(m.name)).join(", ")}. Record app version, device, market and test date, then capture outcomes separately from App Store evidence.</p><ol class="plain-list">${WALKTHROUGH[g.name].map(step=>`<li>${e(step)}</li>`).join("")}</ol><p class="sub">No observed results yet. A product walkthrough and independent human review are interview preparation tasks, not claims about competitor capabilities.</p></div>`);
}
function pilotProduct(g){
  const t=target(g), a=APP_META[g.name], m=t.matched;
  const head="";
  if(state.tab==="competitors")return head+insight(g)+panel(isOverall(g)?"Market-adjusted competitive benchmark":"Competitive benchmark",windowText(g),chart(g))+ `<div class="section-gap">${robustness(g)}</div><div class="section-gap">${friction(g)}</div>`+ (isOverall(g)?`<div class="section-gap">${marketBreakdown(g)}</div>`:"")+ `<div class="section-gap">${foldPanel("Peer products","Positioning based on public product listings; not a hands-on feature audit.",peerTable(g,true))}</div><div class="section-gap">${foldPanel("Coverage and sample limits","Fetched review ranges differ because reviews arrive at different rates.",coverageTable(g))}</div>`;
  if(state.tab==="reviews")return head+friction(g)+`<div class="section-gap">${timeline(g)}</div>`+`<div class="grid-even">${panel("Negative review themes",`${m.negative} negative reviews for ${t.name} · ${windowText(g)}`,themes(t))}${panel("Rating distribution",`${m.n} matched written reviews`,starDistribution(t))}</div><div class="section-gap">${reviewPanel(g)}</div><div class="section-gap">${foldPanel("App release lens","Recent fetched reviews, grouped by the version reported by each reviewer.",versions(t))}</div>`;
  if(state.tab==="experiments")return head+profile(g)+`<div class="section-gap">${walkthrough(g)}</div>`+`<div class="grid-even section-gap">${panel("Proposed internal validation","Hypothesis, experiment and required instrumentation",`<div class="research-card"><h3>${e(a.hypothesis)}</h3><p>${e(a.experiment)}</p><dl><dt>Primary metric</dt><dd>${e(a.metric)}</dd><dt>Guardrails</dt><dd>${e(a.guardrail)}</dd><dt>Event contract</dt><dd><code>${e(a.events)}</code></dd></dl></div>`)}${panel("Interview question","Specific to product strategy and shared data infrastructure",`<div class="research-card"><h3>${e(a.question)}</h3><p>Investigate using internal anonymous aggregated events. Public review evidence cannot establish user-level attribution or revenue effects.</p></div>`)}</div><div class="section-gap">${panel("Suggested data path","Production concept, not part of the deployed prototype",`<div class="flow"><div><b>External signals</b>App Store snapshots and review themes</div><span>→</span><div><b>Warehouse</b>App, market, day, version aggregates</div><span>→</span><div><b>Internal outcomes</b>Curated product event marts</div><span>→</span><div><b>Product teams</b>Experiment design and monitoring</div></div>`)}</div>`;
  return head+insight(g)+`<div class="metrics">${metric(isOverall(g)?"Archived store ratings by market":"Archived store listing rating",listingValue(t,g,"rating"),listingValue(t,g,"rating_count")+" historical ratings",isOverall(g)?"small":"")}${metric("Negative written-review share",pct(m.rate),`${m.negative} of ${m.n} matched reviews`)}${metric(baselineLabel(g),pct(g.peer_mean),g.sufficient?(isOverall(g)?marketWeights(g):"Three selected peers"):"Peer benchmark withheld",g.sufficient?"":"withheld")}${metric("Gap vs peer mean",pp(g.gap),g.sufficient?g.diagnostics?"Bounds: "+pp(g.diagnostics.gap_bounds[0])+" to "+pp(g.diagnostics.gap_bounds[1]):windowText(g):"Minimum n not met",g.gap==null?"small withheld":g.gap>0?"bad":"good")}</div>
    <div class="grid-2"><div class="stack">${panel(isOverall(g)?"Market-adjusted negative review share":"Negative written-review share",windowText(g),chart(g))}${foldPanel("Archived App Store comparison","Dec 18 listing metadata and matched sample size.",peerTable(g))}</div><div class="stack">${panel("What negative reviews mention",`${m.negative} negative reviews · ${marketName(g.country)}`,themes(t))}${profile(g)}</div></div>${isOverall(g)?`<div class="section-gap">${marketBreakdown(g)}</div><div class="section-gap">${commonDates(g)}</div>`:""}<div class="section-gap">${friction(g)}</div><div class="section-gap">${robustness(g)}</div>`;
}
function coverageTable(g){return `<div class="table-scroll"><table><thead><tr><th>App</th>${isOverall(g)?"<th>Market</th>":""}<th>Fetched start</th><th>Fetched end</th><th class="num">All fetched n</th><th class="num">Matched n</th><th>Pages</th></tr></thead><tbody>${g.members.flatMap(m=>(isOverall(g)?m.markets:[m]).map(x=>`<tr><td>${nameCell(m)}</td>${isOverall(g)?`<td>${marketName(x.country)}</td>`:""}<td>${e(x.coverage_start??"—")}</td><td>${e(x.coverage_end??"—")}</td><td class="num">${x.full.n}</td><td class="num">${x.matched.n}</td><td>${x.coverage?.hole?`Gap after page ${x.coverage.prefix_pages} · later pages excluded`:x.fetch_complete?"Fetched":"Incomplete"}</td></tr>`)).join("")}</tbody></table></div><div class="meta-note">Only the contiguous nonempty page prefix is used; pages past an empty/failed page are excluded. The earliest date of that prefix is excluded to avoid a partial day. Windows are capped at 30 days.</div>`;}
function reviewPanel(g){
  const current=state.reviewApp==="target"?target(g):g.members.find(m=>m.id===state.reviewApp)||target(g);
  const tags=[...new Set(current.evidence.map(x=>x.theme))];
  return panel("Review evidence","Bounded, anonymized examples from the matched sample. Themes are not a validated classifier.",`<div class="filters"><label for="review-app">App</label><select id="review-app"><option value="target">${e(g.name)}</option>${g.members.filter(m=>!m.codeway).map(m=>`<option value="${e(m.id)}" ${state.reviewApp===m.id?"selected":""}>${e(m.name)}</option>`).join("")}</select><label for="theme">Theme</label><select id="theme"><option value="all">All themes</option>${tags.map(tag=>`<option ${state.theme===tag?"selected":""} value="${e(tag)}">${e(tag)}</option>`).join("")}</select><input id="review-search" type="search" placeholder="Search examples" aria-label="Search review examples" value="${e(state.search)}"></div><div id="review-results">${reviewResults(current)}</div>`);
}
function reviewResults(member){
  const map=new Map();
  member.evidence.forEach(cat=>cat.reviews.forEach(r=>{const old=map.get((r.country||"")+r.review_id);if(!r.snippet)return;if(old){(r.theme_flags||[cat.theme]).forEach(t=>old.themes.add(t));}else map.set((r.country||"")+r.review_id,{...r,themes:new Set(r.theme_flags||[cat.theme])});}));
  const q=state.search.toLowerCase(), rows=[...map.values()].filter(r=>(state.theme==="all"||r.themes.has(state.theme))&&(!q||r.snippet.toLowerCase().includes(q)||[...r.themes].some(t=>t.toLowerCase().includes(q)))).sort((a,b)=>b.date.localeCompare(a.date));
  return rows.length?rows.map(r=>`<article class="review"><div class="review-head"><span class="rating">${r.rating} / 5 stars</span><span>${e(r.date)}</span>${r.country?`<span>${marketName(r.country)}</span>`:""}<span>v${e(r.version||"unknown")}</span>${[...r.themes].map(t=>`<span class="tag">${e(t)}</span>`).join("")}</div><p>“${e(r.snippet)}”</p>${link(r.url,"Source feed (live)")}</article>`).join(""):`<p class="empty">No included examples match these filters. This does not imply the issue is absent.</p>`;
}
function methodology(){
  const d=state.data;
  return `<div class="page-head"><div><h1>Data & methodology</h1><p class="sub">Reproducible external evidence, with limitations explicit.</p></div></div><div class="metrics">${metric("Observations",num(d.stats.observations),"Distinct app / market / review IDs")}${metric("Feeds fetched",d.stats.ok+"/"+d.stats.pages,"4 pages per product and market")}${metric("Listing snapshots",num(d.stats.listing_snapshots),"12 apps × 2 storefronts")}${metric("Ingestion run",d.run.run_id,"Completed Dec 18, 2026","small")}</div>
  ${panel("Unified market analysis","Same app, requested storefront and platform across all views",'<div class="product-profile"><p>Dec 19 listing gaps are compared within each market/store using the same verified peers. A multi-market listing gap equally weights selected markets only if every gap and peer set is valid. Written-review comparisons use separately dated, quality-gated US/UK historical evidence only. Android listing cards remain qualitative and unattributed. Neither source is silently substituted for the other.</p></div>')}<div class="section-gap">${panel("Data lineage","Python · SQLite · static JSON dashboard",`<div class="flow"><div><b>Collect</b>Apple RSS and Lookup APIs; retry and record page lineage</div><span>→</span><div><b>Normalize</b>SQLite, run observations, review IDs and app metadata</div><span>→</span><div><b>Analyze</b>Common complete window, negative share, keyword themes</div><span>→</span><div><b>Serve</b>Versioned research snapshot, no runtime credentials</div></div><div class="meta-note">The dataset is frozen at the pilot run, not a live feed. The refresh runner can collect a new run into private SQLite and create a reviewable candidate without overwriting production. The SQL-backed aggregation is reproducible from a derived archive of dates, ratings, versions and theme flags; full review text is not included in the public repository. ${link("https://github.com/thestcasa/cwcompetitor","Repository, refresh runner and reproducible tests")}</div>`)}</div>
  <div class="grid-even section-gap">${panel("Comparison rules","Conservative by design",`<div class="product-profile"><ul class="plain-list"><li>Only the same storefront and common date range; last full UTC day before collection.</li><li>Exclude potentially partial first fetched day and cap the comparison at 30 days.</li><li>At least 20 matched reviews for every app and complete page fetches; otherwise withhold peer rates and gap.</li><li>Negative review = rating of 1 or 2 stars. Peer mean = arithmetic mean of three peer proportions.</li><li>Overall combines US and UK matched counts, with 20 pooled reviews per app, complete fetches and at least one matched review per app in each market. Sparse market strata are flagged.</li><li>Adjusted peer share = US share × target US weight + UK share × target UK weight. Each weight is the target’s share of pooled matched observations. Peer mean gives each peer equal weight; listing ratings stay separate.</li><li>Single-market Wilson intervals and overall weighted bounds describe approximate sampling uncertainty, not reviewer selection. The reliability panel combines simultaneous bounds across all app-market cells and shows leave-one-peer-out sensitivity. Same-date market sensitivity uses the shared calendar intersection.</li></ul></div>`)}${panel("What we cannot infer","Important for decision-making",`<div class="product-profile"><ul class="plain-list"><li>Reviews are self-selected and are not estimates of retention, satisfaction, churn or revenue.</li><li>Review-date coverage may be affected by feed pagination, edits and sorting behavior.</li><li>Matched dates do not align acquisition cohorts, pricing, countries outside US/UK or release exposure.</li><li>Themes are multi-label keyword matches, not a validated sentiment or root-cause model. Only billing has a small, AI-assisted quality check, with no human gold-standard labels.</li><li>The outputs propose hypotheses. Validate them with internal events and experiments.</li></ul></div>`)}</div>
  <div class="section-gap">${validationAudit()}</div><div class="section-gap">${panel("Research sources","Company and partner claims are separated from the pilot measurements.",`<div class="source-list">${SOURCES.map(([title,url,detail])=>`<div>${link(url,title)}<p>${e(detail)}</p></div>`).join("")}</div>`)}</div>`;
}
function researchPage(){
 const d=state.data,x=state.expansion,r=state.research,h=state.history;
 if(!d||!x||!r||!h)return pageHead("Research notes","Scope, sources and limitations")+unavailable();
 const verified=x.stats.apple_listing_count+x.stats.play_listing_count;
 return pageHead("Research notes","What is included in the dashboard, how it was assembled, and where the evidence stops.")+
 `<div class="metrics-grid">${metric("Products","3 + 9 peers","Learna, Retake and Cleanup")}${metric("Listing cells",verified+" / "+x.cells.length,"Six requested markets · two stores")}${metric("Written-review archive","US + UK","App Store only")}${metric("Published snapshots",num(h.distinct_days.length),"Dated, reviewed releases")}</div>`+
 panel("Evidence used","The dashboard keeps store listings, written reviews and product context separate.",`<div class="research-summary"><div><h3>Store listings</h3><p>Public App Store and Google Play ratings, rating counts and listing links for the three products and selected peers. Comparisons stay within the same requested market and store.</p></div><div><h3>Written reviews</h3><p>A frozen App Store archive supports the US and UK review comparisons. Broader review collection did not pass the coverage checks, so those results are withheld.</p></div><div><h3>Product context</h3><p>Public Codeway and partner pages provide background for the proposed investigations. They are cited as company or partner claims, not treated as measured outcomes.</p></div></div>`)+
 `<div class="grid-even section-gap">${panel("How to read the results","Useful signals, not causal conclusions",`<div class="product-profile"><ul class="plain-list"><li>Store ratings are historical aggregates, not controlled samples.</li><li>Written reviews are self-selected and do not estimate retention, revenue or overall satisfaction.</li><li>Google Play request geography does not establish reviewer residence.</li><li>Review themes and opportunity cards suggest what to investigate next; they do not prove a cause.</li></ul></div>`)}${panel("Coverage decisions","Missing or weak evidence is left visible",`<div class="product-profile"><ul class="plain-list"><li>A rating gap is shown only when the same peer set is available across the selected scope.</li><li>Written-review comparisons require complete feeds and enough matched reviews for every product.</li><li>Unavailable cells are withheld rather than filled or inferred.</li><li>Dates and source links remain attached to the relevant evidence.</li></ul></div>`)}</div>`+
 `<div class="section-gap">${panel("Build","Small static application backed by reviewed data files",`<div class="product-profile"><p>Python scripts collect and prepare public source data. The deployed site is dependency-free HTML, CSS and JavaScript reading versioned JSON snapshots. It contains no runtime credentials and does not update published results automatically.</p><p>${link("https://github.com/thestcasa/cwcompetitor","Source code and reproducibility notes")}</p></div>`)}</div>`+
 `<div class="section-gap">${panel("Main sources","Public pages used for data and product context",`<div class="source-list">${SOURCES.slice(0,5).map(([title,url,detail])=>`<div>${link(url,title)}<p>${e(detail)}</p></div>`).join("")}</div>`)}</div>`;
}
const EXP_MARKETS=["us","gb","de","fr","es","it"];
const EXP_LABELS={us:"US",gb:"UK",de:"Germany",fr:"France",es:"Spain",it:"Italy",all:"All 6 markets"};
const EXP_PLATFORM={ios:"App Store",android:"Google Play",both:"Both stores"};
const rating=v=>typeof v==="number"?v.toFixed(2):"—";
const validPlatform=p=>Object.hasOwn(EXP_PLATFORM,p)?p:"both";
function canonicalMarket(value){
 if(!value||value==="all")return "all";
 const parts=EXP_MARKETS.filter(c=>String(value).split(",").includes(c));
 return !parts.length||parts.length===EXP_MARKETS.length?"all":parts.join(",");
}
const marketsFor=c=>canonicalMarket(c)==="all"?EXP_MARKETS:canonicalMarket(c).split(",");
const selectedMarkets=()=>marketsFor(state.country);
const selectedPlatforms=()=>state.platform==="both"?["ios","android"]:[state.platform];
const scopeName=c=>canonicalMarket(c)==="all"?"All 6 markets":marketsFor(c).map(k=>EXP_LABELS[k]).join(" + ");
const pilotMarkets=()=>state.platform==="android"?[]:selectedMarkets().filter(c=>["us","gb"].includes(c));
const pilotScope=()=>pilotMarkets().length===2?"all":pilotMarkets()[0]||null;
const pilotLabel=()=>pilotMarkets().map(c=>EXP_LABELS[c]).join(" + ");
const pilotComplete=()=>pilotMarkets().length===selectedMarkets().length&&state.platform==="ios";
function routeFor(page=state.page,market=state.country,platform=state.platform,app=state.app,tab=state.tab){
 market=canonicalMarket(market);platform=validPlatform(platform);
 if(page==="product")return [app,market,tab,platform].join("/");
 if(page==="portfolio")return ["portfolio",market,platform].join("/");
 if(page==="lab")return ["lab",state.labApp,market,platform].join("/");
 if(page==="classification")return [page,market,platform,state.semanticApp].join("/");
 if(page==="monitor")return [page,market,platform,state.histApp].join("/");
 return [page,market,platform].join("/");
}
function scopeControls(){
 const options=[["all","All 6 markets"],["us,gb","US + UK"],["de,fr,es,it","EU (4 tracked markets)"],...EXP_MARKETS.map(c=>[c,EXP_LABELS[c]])];
 if(!options.some(([k])=>k===state.country))options.push([state.country,scopeName(state.country)]);
 options.push(["custom","Custom selection…"]);
 return '<div class="scope-controls"><div class="scope-market-field">'+expSelect("scope-market","Market",options,state.country)+
 '<div id="scope-custom-panel" class="scope-options" role="group" aria-label="Custom market selection" hidden><div class="scope-options-head"><strong>Select markets</strong><button class="scope-clear" type="button" id="scope-clear">Clear</button></div>'+EXP_MARKETS.map(c=>'<label><input type="checkbox" name="scope-country" value="'+c+'" '+(selectedMarkets().includes(c)?"checked":"")+'> '+e(EXP_LABELS[c])+'</label>').join("")+'<div class="scope-options-actions"><button class="secondary" type="button" id="scope-cancel">Cancel</button><button class="secondary" type="button" id="scope-apply">Apply selection</button></div><small id="scope-error" role="status"></small></div></div>'+
 expSelect("scope-platform","Platform",[["both","Both stores"],["ios","App Store"],["android","Google Play"]],state.platform)+'</div>';
}
function showCustomMarkets(){
 const current=selectedMarkets();
 for(const checkbox of document.querySelectorAll('input[name="scope-country"]'))checkbox.checked=current.includes(checkbox.value);
 $("#scope-error").textContent="";
 $("#scope-custom-panel").hidden=false;
 document.querySelector('input[name="scope-country"]')?.focus?.();
}
function cancelCustomMarkets(){
 $("#scope-custom-panel").hidden=true;
 $("#scope-market").value=state.country;
 $("#scope-market").focus?.();
}
function expSelect(id,label,opts,value){return `<label class="exp-filter" for="${id}"><span>${e(label)}</span><select id="${id}">${opts.map(([k,v])=>`<option value="${e(k)}" ${k===value?"selected":""}>${e(v)}</option>`).join("")}</select></label>`;}
function expCell(app,market,platform){return state.expansion?.cells.find(x=>x.app===app&&x.country===market&&x.platform===platform);}
function expRatingCell(c){return c?.status==="ok"?`<strong>${rating(c.rating)}</strong><small>${num(c.rating_count)} ratings</small>${c.url?link(c.url,"Source"):""}`:`<strong>—</strong><small>${c?.status==="unmapped"?"Not verified":"Unavailable"}</small>`;}
function selectedCells(products){
 const markets=selectedMarkets(),platforms=selectedPlatforms();
 const verticals=products.map(app=>state.expansion?.cells.find(c=>c.app===app)?.vertical);
 return (state.expansion?.cells||[]).filter(c=>markets.includes(c.country)&&platforms.includes(c.platform)&&verticals.includes(c.vertical));
}
function selectedBenchmarks(products){
 return (state.expansion?.listing_benchmarks||[]).filter(b=>products.includes(b.name)&&selectedMarkets().includes(b.country));
}
// Equal storefront weights and identical peer identities. Missing cells or changed peers withhold the aggregate.
function listingSummary(app,platform,markets=selectedMarkets()){
 const rows=markets.map(c=>state.expansion?.listing_benchmarks.find(b=>b.name===app&&b.country===c));
 const eligible=rows.filter(b=>Number.isFinite(b?.[platform]?.gap)&&b.peers.length>=2);
 const samePeers=eligible.length>0&&eligible.every(b=>[...b.peers].sort().join("|")===[...eligible[0].peers].sort().join("|"));
 const complete=eligible.length===markets.length&&samePeers;
 return {covered:eligible.length,total:markets.length,gap:complete?eligible.reduce((n,b)=>n+b[platform].gap,0)/markets.length:null,peers:complete?eligible[0].peers:[]};
}
const starGap=v=>v==null?"Withheld":(v>0?"+":"")+v.toFixed(2)+" ★";
// Copy is derived from the active scope, not from an all-market static opportunity ranking.
function productInsight(app){
 const markets=selectedMarkets(),platforms=selectedPlatforms();
 const summaries=platforms.map(p=>({p,...listingSummary(app,p)}));
 const eligible=summaries.filter(b=>b.gap!==null);
 const deficit=eligible.filter(b=>b.gap<0);
 const listingSignal=!eligible.length?"The selected listing benchmark is withheld.":deficit.length?deficit.length===eligible.length&&eligible.length===platforms.length?"Ratings trail the common peers in the selected store scope.":"A peer-rating deficit is visible in at least one selected store.":eligible.length===platforms.length?"Selected listing ratings are at or above the common peer mean.":"Available listing comparisons are non-negative; other store gaps are withheld.";
 if(app==="Retake"){
  const android=summaries.find(b=>b.p==="android"),ios=summaries.find(b=>b.p==="ios");
  const valid=selectedBenchmarks([app]).filter(b=>Number.isFinite(b.android?.gap)&&Number.isFinite(b.ios?.gap));
  const worse=valid.filter(b=>b.android.gap<b.ios.gap).length;
  const crossStore=android?.gap!=null&&ios?.gap!=null&&valid.length===markets.length&&worse>0;
  return {title:crossStore||android?.gap<0?"Investigate the Android gap":"Validate output acceptance",signal:crossStore?`Android's peer gap is weaker than iOS in ${worse}/${markets.length} selected market${markets.length===1?"":"s"}.`:listingSignal,
    action:"Compare generation failures, latency and accepted outputs by device, OS and app version.",metric:"Accepted outputs per generation",tab:"competitors",source:"listing"};
 }
 if(app==="Cleanup"){
  const uk=platforms.includes("ios")&&markets.includes("gb")?groups().find(g=>g.name===app&&g.country==="gb"):null;
  if(uk?.sufficient&&uk.gap>0){
   const m=target(uk).matched,billing=m.themes["Billing / subscription"]||0;
   return {title:"Investigate billing friction",signal:`UK iOS archive (Dec 18): ${pp(uk.gap)} negative-review gap; ${billing}/${m.negative} negative reviews mention billing. Directional evidence only.`,
     action:"Test clearer trial terms and measure refunds; validate storage recovery separately.",metric:"Refund requests per paid trial",tab:"reviews",country:"gb",platform:"ios",source:"uk-ios-archive"};
  }
  return {title:"Validate trial clarity",signal:listingSignal+" No eligible UK iOS billing signal in this scope.",action:"Test trial-term comprehension and first verified storage recovery.",metric:"Refund requests per paid trial",tab:"experiments",source:"listing"};
 }
 return {title:"Validate tutor feedback",signal:listingSignal+" Listing ratings do not identify a learning-quality cause.",action:"Evaluate correction accuracy on silence, errors and valid speech; monitor response time.",metric:"Incorrect praise per invalid turn",tab:"experiments",source:"listing"};
}
function opportunityItem(app,platforms){
 const x=productInsight(app),o=state.opportunities?.items.find(item=>item.app===app);
 const open=state.opportunityAnchor==="all"||state.opportunityAnchor===app;
 const evidenceLabel=x.source==="uk-ios-archive"?"View UK iOS evidence":x.tab==="competitors"?"Explore comparison":"View proposed experiment";
 return `<details class="merged-opportunity" id="opportunity-${e(app)}"${open?" open":""}>
  <summary><div class="opportunity-summary-title">${nameCell({name:app,id:APP_META[app].id,codeway:true})}<div><span class="eyebrow">${e(app)} · ${e(o?.scope||"Selected market and store scope")}</span><h3>${e(x.title)}</h3></div></div><div class="opportunity-gaps">${platforms.map(p=>{const b=listingSummary(app,p);return `<span><small>${e(EXP_PLATFORM[p])}</small><strong class="${b.gap==null?"withheld":b.gap<0?"bad":"good"}">${starGap(b.gap)}</strong></span>`;}).join("")}</div><span class="status limited">${e(o?.confidence||"Proposed validation")}</span><span class="disclosure-chevron" aria-hidden="true"></span></summary>
  <div class="merged-opportunity-body"><div class="opp-evidence"><h3>Observed signal</h3><p>${e(x.signal)}</p><button class="text-button" data-app="${e(app)}" data-review-tab="${e(x.tab)}"${x.country?` data-country="${e(x.country)}" data-platform="${e(x.platform)}"`:""}>${e(evidenceLabel)} →</button></div><div class="opp-grid"><div><h3>Hypothesis</h3><p>${e(o?.hypothesis||APP_META[app].hypothesis)}</p></div><div><h3>Next validation</h3><p>${e(x.action)}</p></div><div><h3>Success metric</h3><p>${e(x.metric)}</p></div><div><h3>Guardrails</h3><p>${e(o?.guardrail||APP_META[app].guardrail)}</p></div></div><div class="opp-footer"><span>Suggested owner: ${e(o?.owner||"Product + data")}</span></div></div>
 </details>`;
}
function listingOverview(products,actionable=false){
 if(!state.expansion)return unavailable();
 const markets=selectedMarkets(),platforms=selectedPlatforms(),rows=selectedCells(products);
 const valid=rows.filter(r=>r.status==="ok"&&Number.isFinite(r.rating));
 const matrix=products.map(app=>`<tr><th>${nameCell({name:app,id:APP_META[app].id,codeway:true})}</th>${markets.map(c=>`<td><div class="exp-rating-pair">${platforms.map(p=>{const cell=expCell(app,c,p);return `<div class="exp-score ${p}"><span>${p==="ios"?"iOS":"Android"}</span><strong>${rating(cell?.rating)}</strong><div class="mini-track"><b style="width:${stylePct((cell?.rating??0)*20)}%"></b></div></div>`;}).join("")}</div></td>`).join("")}</tr>`).join("");
 const metrics=`<div class="portfolio-metrics">${metric("Verified listing cells",num(valid.length)+" / "+rows.length,"Dec 19 snapshot · selected scope")}${metric("Markets",num(markets.length),scopeName(state.country))}${metric("Platforms",num(platforms.length),platforms.map(p=>EXP_PLATFORM[p]).join(" + "))}${metric("Archived review coverage",pilotMarkets().length+" / "+markets.length,pilotMarkets().length?"iOS only · Dec 18":"No approved written-review sample","small")}</div>`;
 const ordered=["Retake","Cleanup","Learna"].filter(app=>products.includes(app));
 const cards=actionable?
  panel("Product opportunities","Observed signals, hypotheses and validation plans · expand an opportunity for the complete decision path",`<div id="product-opportunities" class="opportunity-list merged-opportunities">${ordered.map(app=>opportunityItem(app,platforms)).join("")}</div><div class="meta-note">Gaps compare a product with its common-peer mean, equally weighting selected markets. Stores are not pooled. Incomplete comparisons are withheld. Opportunity details adapt to the selected scope; published evidence may cover a broader dated scope. Proposed investigations are hypotheses, not established causes.</div>`):
  panel("Competitive rating gaps","Target listing rating minus the same peer mean · equal weight per selected market and store",`<div class="portfolio-cards unified-cards">${products.map(app=>`<section class="portfolio-card"><header>${nameCell({name:app,id:APP_META[app].id,codeway:true})}</header>${platforms.map(p=>{const b=listingSummary(app,p);return `<div class="unified-gap"><span>${e(EXP_PLATFORM[p])}</span><strong class="${b.gap==null?"withheld":b.gap<0?"bad":"good"}">${starGap(b.gap)}</strong><small>${b.covered}/${b.total} market cells eligible${b.gap==null?" · aggregate withheld":""}</small></div>`;}).join("")}${products.length>1?`<button class="secondary" data-app="${e(app)}">Investigate ${e(app)} ›</button>`:""}</section>`).join("")}</div><div class="meta-note">Gaps compare a product with its common-peer mean, equally weighting selected markets. Stores are not pooled. Incomplete comparisons are withheld.</div>`);
 return (actionable?cards+'<div class="section-gap">'+metrics+'</div>':metrics+cards)+`
 <div class="section-gap">${panel("Store rating matrix","Displayed store rating out of 5 · no pooling or population weighting",`<div class="matrix-wrap"><table class="matrix exp-matrix" style="min-width:${Math.max(420,135+markets.length*110)}px"><thead><tr><th>Codeway product</th>${markets.map(c=>`<th>${e(EXP_LABELS[c])}</th>`).join("")}</tr></thead><tbody>${matrix}</tbody></table></div><div class="meta-note">Each cell is an independent requested storefront observation. Google Play request geography does not establish reviewer residence. Rating counts can repeat across regions and must not be summed.</div>`)}</div>`;
}
function listingDetails(products){
 if(!state.expansion)return unavailable();
 const markets=selectedMarkets(),platforms=selectedPlatforms(),rows=selectedCells(products),relative=selectedBenchmarks(products);
 const table=markets.map(c=>rows.filter(r=>r.country===c&&r.platform===platforms[0]).map(first=>{const cells=platforms.map(p=>expCell(first.app,c,p));return `<tr class="${first.codeway?"target-row":""}"><td>${nameCell({name:first.app,id:first.app_id,codeway:first.codeway})}</td><td>${e(EXP_LABELS[c])}</td>${cells.map(z=>`<td class="exp-table-rating">${expRatingCell(z)}${z?.downloads_band?`<small>${e(z.downloads_band)} downloads</small>`:""}</td>`).join("")}</tr>`;}).join("")).join("");
 return foldPanel("Peer-relative listing ratings","Dec 19 · same verified competitors on both stores, equal-weight peer mean",`<div class="table-scroll"><table class="exp-table"><thead><tr><th>Product</th><th>Market</th>${platforms.map(p=>`<th>${e(EXP_PLATFORM[p])} peer gap</th>`).join("")}<th>Common peers</th></tr></thead><tbody>${relative.map(b=>`<tr><td>${e(b.name)}</td><td>${e(EXP_LABELS[b.country])}</td>${platforms.map(p=>`<td><strong class="${b[p].gap==null?"withheld":b[p].gap<0?"bad":"good"}">${starGap(b[p].gap)}</strong><small class="exp-relative-note">Target ${rating(b[p].rating)} / peers ${rating(b[p].peer_mean)}</small></td>`).join("")}<td>${e(b.peers.join(", "))}</td></tr>`).join("")}</tbody></table></div><div class="meta-note">At least two common peers required. Cleanup excludes Clever Cleaner from both sides because no Android match was verified. Historical listing aggregates are not matched cohorts or a causal quality ranking.</div>`,state.page==="product"&&state.tab==="competitors")+
 '<div class="section-gap">'+foldPanel("Competitive landscape","Identical product mappings where verified · historical listing aggregates",`<div class="table-scroll"><table class="exp-table"><thead><tr><th>Application</th><th>Market</th>${platforms.map(p=>`<th>${e(EXP_PLATFORM[p])}</th>`).join("")}</tr></thead><tbody>${table}</tbody></table></div><div class="meta-note">Unmapped listings are not imputed. Google Play downloads are rounded store bands, not country-specific installs. Rating definitions differ between stores.</div>`,state.page==="product"&&state.tab==="competitors")+'</div>';
}
function reviewPortfolio(products){
 const markets=selectedMarkets(),platforms=selectedPlatforms(),scope=pilotScope();
 const base=products.flatMap(app=>platforms.map(platform=>{
  const g=platform==="ios"&&scope?groups().find(g=>g.name===app&&g.country===scope):null;
  return `<tr><th>${e(app)}<small>${e(EXP_PLATFORM[platform])}</small></th>${markets.map(c=>{
   const part=platform==="ios"?groups().find(g=>g.name===app&&g.country===c):null;
   return `<td data-review-market="${c}" data-review-platform="${platform}"><button class="signal-cell ${part?.sufficient?(part.gap>0?"negative":"positive"):"neutral"}" data-app="${app}" data-country="${c}" data-platform="${platform}" data-review-tab="reviews"><strong>${pp(part?.gap)}</strong><small>${part?"Dec 18 · n = "+target(part).matched.n+(part.sufficient?"":" · peer gate failed"):"No approved sample"}</small></button></td>`;
  }).join("")}${scope&&markets.length>1?`<td data-archive-subset>${g?`<strong>${pp(g.gap)}</strong><small>${e(pilotLabel())} · iOS only · n = ${target(g).matched.n}</small>`:"<small>Not available</small>"}</td>`:""}</tr>`;
 })).join("");
 return '<div class="section-gap">'+foldPanel("Written-review benchmark","Gap in 1–2 star written reviews against selected peers · approved historical samples only",`<div class="matrix-wrap"><table class="matrix heatmap" style="min-width:${Math.max(420,125+markets.length*122+(scope&&markets.length>1?150:0))}px"><thead><tr><th>Product / store</th>${markets.map(c=>`<th>${e(EXP_LABELS[c])}</th>`).join("")}${scope&&markets.length>1?"<th>Archived iOS subset</th>":""}</tr></thead><tbody>${base}</tbody></table></div><div class="meta-note">${scope?`Approved archived evidence covers ${e(pilotLabel())} on iOS${pilotComplete()?".":", not the entire selected scope."} Combined archived rates use the target's observed market mix. `:"No approved written reviews for this scope. "}The Dec 19 expanded reviews failed eligibility; unobserved values are withheld, not zero. Each cell has its own matched dates and sample gate.</div>`,state.page==="product"&&state.tab==="reviews")+'</div>';
}
function coveragePanel(products){
 if(!state.expansion)return unavailable();
 const rows=selectedCells(products),ios=rows.filter(r=>r.platform==="ios"),play=rows.filter(r=>r.platform==="android");
 const probe=state.coverageProbe, probeGroups=probe?.groups.filter(g=>products.includes(g.product)&&selectedMarkets().includes(g.market))||[], probeCells=probeGroups.flatMap(g=>g.cells);
 const probeText=ios.length&&probeCells.length?`<div class="meta-note"><strong>Latest probe · ${e(probe.date.slice(0,10))}:</strong> ${probeCells.filter(c=>c.unique_reviews>0).length}/${probeCells.length} selected first-page feeds returned reviews; ${probeGroups.filter(g=>g.first_page_complete).length}/${probeGroups.length} complete peer groups. Counts are diagnostic, not benchmark evidence. ${link("https://github.com/thestcasa/cwcompetitor/blob/main/AUDIT_V4.md","Acquisition audit")}</div>`:"";
 return foldPanel("Review ingestion health","Dec 19 candidate · coverage is a quality gate, not a product metric",
 probeText+`<div class="meta-note">${ios.length?`${ios.filter(c=>c.prefix_pages>0).length} of ${ios.length} selected iOS feeds have a nonempty first page. Fresh candidate remains quarantined; no fresh rates are published. `:""}${play.length?"Google Play listing cards lack representative country-level review coverage. No Android negative-share estimate is shown.":""}</div>`+
 (ios.length?`<div class="table-scroll"><table class="exp-table"><thead><tr><th>Application</th><th>Market</th><th>Captured n</th><th>Contiguous pages</th><th>Coverage</th></tr></thead><tbody>${ios.map(c=>`<tr><td>${e(c.app)}</td><td>${e(EXP_LABELS[c.country])}</td><td>${num(c.captured_n)}</td><td>${c.prefix_pages} / ${c.pages_requested}</td><td><span class="status limited">${c.hole?"Page gap":c.review_coverage==="missing"?"No first page":c.review_coverage==="partial"?"Partial":"Complete"}</span></td></tr>`).join("")}</tbody></table></div>`:"")+
 '<div class="meta-note">'+link("https://github.com/thestcasa/cwcompetitor","Collection audit and authorized data import")+'</div>');
}
function product(){
 const app=state.app,g=group(),a=APP_META[app],t={name:app,id:a.id};
 const tabs=[["overview","Overview"],["competitors","Competitors"],["reviews","Review evidence"],["experiments","Experiments"]];
 const head=`<div class="page-head"><div class="headline">${icon(t)}<div><h1>${e(app)}</h1><p class="sub">${e(a.vertical)} · ${e(a.model)}</p></div></div></div>`+scopeControls()+`<div class="tabs" role="group" aria-label="Analysis section">${tabs.map(([id,label])=>`<button data-tab="${id}" aria-pressed="${state.tab===id}" class="${state.tab===id?"active":""}">${label}</button>`).join("")}</div>`;
 if(state.tab==="experiments")return head+pilotProduct(groups().find(x=>x.name===app&&x.country==="us"));
 const archive=g?`<div class="archive-heading"><h2>Archived written-review evidence</h2><p class="sub">Dec 18 · ${e(pilotLabel())} · App Store only. ${pilotComplete()?"This matches the selected scope.":"Historical subset only; not a benchmark for the complete selected scope."}</p></div>`+pilotProduct(g):
 panel("Written-review evidence unavailable","No approved matched sample for the selected markets/platform",'<div class="empty">The Dec 19 candidate did not meet coverage requirements. No rates, peer gaps or issue incidence will be inferred.</div>');
 if(state.tab==="reviews")return head+reviewPortfolio([app])+ '<div class="section-gap">'+archive+'</div><div class="section-gap">'+coveragePanel([app])+'</div>';
 if(state.tab==="competitors")return head+listingOverview([app])+'<div class="section-gap">'+listingDetails([app])+'</div><div class="section-gap">'+archive+'</div><div class="section-gap">'+coveragePanel([app])+'</div>';
 return head+listingOverview([app])+reviewPortfolio([app])+'<div class="section-gap">'+archive+'</div><div class="section-gap">'+listingDetails([app])+'</div><div class="section-gap">'+coveragePanel([app])+'</div>';
}
// Scope-aligned export: preserve source and date, never mix listing stars and written-review percentages.
function exportRows(){
 const products=state.page==="product"?[state.app]:Object.keys(APP_META);
 const rows=selectedCells(products).map(c=>({metric_type:"listing",source:c.platform==="ios"?"apple_lookup":"google_play_listing",snapshot_date:c.fetched_at?.slice(0,10),product:products.find(a=>state.expansion.cells.find(x=>x.app===a)?.vertical===c.vertical),app:c.app,market:c.country,platform:c.platform,status:c.status,rating:c.rating,rating_count:c.rating_count,source_url:c.url}));
 for(const app of products)for(const market of selectedMarkets())for(const platform of selectedPlatforms()){
  const g=platform==="ios"?groups().find(x=>x.name===app&&x.country===market):null;
  if(!g){rows.push({metric_type:"written_review",product:app,app,market,platform,status:"no_approved_sample"});continue;}
  for(const m of g.members)rows.push({metric_type:"written_review",source:"apple_rss_pilot",snapshot_date:state.data.run.started_at.slice(0,10),product:app,app:m.name,market,platform,status:g.sufficient?"eligible":"withheld",matched_n:m.matched.n,negative_share:g.sufficient||m.codeway?m.matched.rate:null,peer_gap:m.codeway?g.gap:null,window_start:g.window_start,window_end:g.window_end});
 }
 for(const b of selectedBenchmarks(products))for(const platform of selectedPlatforms()){
  rows.push({metric_type:"market_listing_gap",source:"dec19_listing_snapshot",snapshot_date:state.expansion.apple_run.started_at.slice(0,10),product:b.name,app:b.name,market:b.country,platform,status:b[platform].gap==null?"withheld":"eligible",peer_gap:b[platform].gap});
 }
 for(const app of products)for(const platform of selectedPlatforms()){
  const b=listingSummary(app,platform);
  rows.push({metric_type:"equal_market_listing_gap",source:"dec19_listing_snapshot",snapshot_date:state.expansion?.apple_run?.started_at?.slice(0,10),product:app,app,market:selectedMarkets().join(","),platform,status:b.gap==null?"withheld":"eligible",peer_gap:b.gap,markets_covered:b.covered});
 }
 const scope=pilotScope();
 if(scope==="all"&&selectedMarkets().length>1)for(const app of products){
  const g=groups().find(x=>x.name===app&&x.country==="all");
  for(const m of g.members)rows.push({metric_type:"standardized_written_review_subset",source:"apple_rss_pilot",snapshot_date:state.data.run.started_at.slice(0,10),product:app,app:m.name,market:"us,gb",platform:"ios",status:g.sufficient?"eligible":"withheld",matched_n:m.matched.n,negative_share:g.sufficient||m.codeway?m.adjusted?.rate:null,peer_gap:m.codeway?g.gap:null});
 }
 return rows;
}
const RESEARCH_PAGES={research:"Research notes"};
function pageHead(title,sub){return `<div class="page-head"><div><h1>${e(title)}</h1><p class="sub">${e(sub)}</p></div></div>`;}
function unavailable(){return '<div class="empty">Research artifact unavailable. The dated pilot remains accessible.</div>';}
function monitorPage(){
 const h=state.history,r=state.research,x=state.expansion;if(!h||!r||!x)return pageHead("Source health & history","Collection observability")+unavailable();
 const selection=h.series.filter(s=>s.codeway&&(state.histApp==="all"||s.app===state.histApp)&&selectedMarkets().includes(s.country)&&selectedPlatforms().includes(s.platform));
 const cells=r.apple_probe.cells, card=r.android_qualitative, days=h.distinct_days;
 const chartRows=selection.filter(s=>s.observations.length>1);
 return pageHead("Source health & history","Collection observability and listing history. Summary cards describe the full source run; history is filtered below.")+scopeControls()+
 `<div class="metrics-grid">${metric("Verified listing cells",num(x.stats.apple_listing_count+x.stats.play_listing_count),"72 iOS · 66 Android")}${metric("Contiguous repair recovery",r.apple_probe.recovered_cells+"/"+cells.length,"Targeted retry probe · DE / IT")}${metric("Dated snapshots",num(days.length),days.join(" · "))}${metric("Eligible change alerts",num(h.alert_count),h.series.filter(s=>s.monitor.status==="insufficient_history").length+" series lack history")}</div>`+
 panel("Source reliability","A successful transport request is not a successful data collection.",`<div class="source-grid"><div><h3>Apple public feed</h3><strong>${num(x.stats.apple_empty_pages)} / ${num(x.stats.apple_pages)} empty pages</strong><p>All six target-market cells in the retry probe still lack a contiguous first page. Whole-cell retries are now bounded and recorded. Expanded written-review comparisons remain withheld.</p><a class="text-link" href="#markets/all/ios/all">Inspect coverage →</a></div><div><h3>Google Play public listings</h3><strong>${card.card_appearances} appearances → ${card.unique_cards} unique cards</strong><p>${card.unique_negative_cards} unique cards rated 1–2 stars. English listing selection can repeat across countries; no country-level or negative-share inference.</p><a class="text-link" href="#classification">Inspect qualitative evidence →</a></div><div><h3>Authorized review import</h3><strong>Ready for credentials or exports</strong><p>Provider-neutral CSV importer validates identity, dates, rating and geography, deduplicates edits and keeps raw text private. Google Play Developer API / App Store Connect require access to the relevant apps. No licensed review export supplied.</p>${link("https://github.com/thestcasa/cwcompetitor#authorized-review-import","Integration instructions")}</div></div><details class="probe-details"><summary>Apple retry attempts (${cells.length} cells)</summary><div class="table-scroll"><table><thead><tr><th>Application</th><th>Market</th><th>Attempt 1</th><th>Attempt 2</th><th>Chosen prefix</th></tr></thead><tbody>${cells.map(c=>`<tr><td>${e(Object.keys(APP_META).find(a=>APP_META[a].id===c.app_id)||c.app_id)}</td><td>${e(EXP_LABELS[c.country])}</td><td>${c.attempts[0].nonempty_pages}/4 nonempty</td><td>${c.attempts[1].nonempty_pages}/4 nonempty</td><td>${c.attempts.find(a=>a.selected).prefix_pages}/4</td></tr>`).join("")}</tbody></table></div></details>`)+
 panel("Listing rating history","Same app, platform and storefront. No fabricated or interpolated history.",`<div class="exp-controls">${expSelect("hist-app","Product",[["all","All products"],...Object.keys(APP_META).map(a=>[a,a])],state.histApp)}</div><p class="meta-note">${h.matched_series} app/store/market series have repeat dates across the full peer set. Android has only one dated release so far.</p><div class="table-scroll"><table class="history-table"><thead><tr><th>App · market</th><th>Store</th>${days.map(d=>`<th class="num">${e(isoShort(d))}</th>`).join("")}<th class="num">Change</th><th>Watch status</th></tr></thead><tbody>${selection.map(s=>`<tr><td><strong>${e(s.app)}</strong><small>${e(EXP_LABELS[s.country])}</small></td><td>${e(EXP_PLATFORM[s.platform])}</td>${days.map(d=>`<td class="num">${rating(s.observations.find(r=>r.day===d)?.rating)}</td>`).join("")}<td class="num">${s.first_last_delta==null?"—":(s.first_last_delta>0?"+":"")+s.first_last_delta.toFixed(3)}</td><td><span class="status limited">${s.monitor.status==="rating_shift"?"Shift detected":s.monitor.status==="no_shift"?"No shift":"Not enough history"}</span></td></tr>`).join("")}</tbody></table></div><div class="meta-note">${e(h.policy)} Daily candidate archives extend history; public releases require review. Missing values are unobserved, not zero.</div>`);
}
function classifyPage(){
 const r=state.research?.semantic;if(!r)return pageHead("Review intelligence","Contextual classification")+unavailable();
 const platforms=selectedPlatforms(),markets=selectedMarkets();
 const selected=r.records.filter(x=>platforms.includes(x.platform)&&(state.semanticApp==="all"||x.app===state.semanticApp)&&(x.platform==="ios"?markets.includes(x.market):state.country==="all"));
 const options=[["all","All sampled apps"],...[...new Set(r.records.filter(x=>platforms.includes(x.platform)).map(x=>x.app))].sort().map(x=>[x,x])];
 return pageHead("Review intelligence","Exploratory annotations, not representative review incidence.")+scopeControls()+
 '<div class="exp-controls">'+expSelect("sem-app","Application",options,state.semanticApp)+'</div>'+
 (platforms.includes("android")&&state.country!=="all"?'<div class="insight warn"><div><h3>Android country attribution unavailable</h3><p>Selected Android listing cards cannot establish reviewer geography. Select All 6 markets to see those qualitative records as an unattributed sample.</p></div></div>':"")+
 platforms.map(source=>{
 const a=r.reports[source],records=selected.filter(x=>x.platform===source);
 const labels=[...new Set(records.flatMap(x=>x.labels))].map(l=>[l,records.filter(x=>x.labels.includes(l)).length]).sort((a,b)=>b[1]-a[1]);
 const max=Math.max(1,...labels.map(x=>x[1]));const journeys=Object.entries(records.reduce((acc,x)=>(acc[x.journey]=(acc[x.journey]||0)+1,acc),{})).sort((a,b)=>b[1]-a[1]);
 return '<div class="section-gap">'+panel(EXP_PLATFORM[source]+" contextual annotations",records.length+" selected annotations · exploratory, multi-label counts",`<div class="semantic-grid"><div><h3>Issue taxonomy</h3>${labels.map(([l,n])=>`<div class="semantic-bar"><span>${e(l)}</span><div class="mini-track"><b style="width:${stylePct(n/max*100)}%"></b></div><strong>${n}</strong></div>`).join("")||'<p class="sub">No annotations for this selection.</p>'}</div><div><h3>Customer journey</h3>${journeys.map(([l,n])=>`<div class="journey-row"><span>${e(l)}</span><strong>${n}</strong></div>`).join("")}<p class="meta-note">One primary journey and one or more issues. iOS labels are exploratory; Android selected cards are unattributed.</p></div></div><details><summary>Inspect ${records.length} annotation records</summary><div class="table-scroll"><table><thead><tr><th>App</th><th>Rating</th><th>Contextual issues</th><th>Journey</th></tr></thead><tbody>${records.map(x=>`<tr><td>${e(x.app)}<small>${e(x.market?EXP_LABELS[x.market]:"Unattributed listing card")} · ${e(x.id.slice(0,8))}</small></td><td>${x.rating} ★</td><td>${e(x.labels.join(" · "))}</td><td>${e(x.journey)}</td></tr>`).join("")}</tbody></table></div></details>`)+'</div><div class="section-gap">'+panel(EXP_PLATFORM[source]+" frozen keyword audit","Full source validation sample, not the filtered market/product scope.",`<div class="metrics-grid">${metric("Annotated source sample",num(a.n),"Unique 1–2 star review IDs")}${metric("Keyword precision",pct(a.micro.precision),"AI-assisted reference")}${metric("Keyword recall",pct(a.micro.recall),"Original seven themes")}${metric("Keyword micro-F1",pct(a.micro.f1),"Not classifier deployment accuracy")}</div><div class="table-scroll"><table><thead><tr><th>Theme</th><th>Support</th><th>Precision</th><th>Recall</th><th>F1</th></tr></thead><tbody>${Object.entries(a.per_theme).map(([k,v])=>`<tr><td>${e(k)}</td><td>${v.support}</td><td>${pct(v.precision)}</td><td>${pct(v.recall)}</td><td>${pct(v.f1)}</td></tr>`).join("")}</tbody></table></div><div class="meta-note">${e(r.method)} ${e(r.sampling)} No population inference or human gold-standard labels.</div>`)+'</div>';
 }).join("");
}
const LISTING_CLAIMS={
 Learna:["English and Spanish practice with conversational exercises, vocabulary and pronunciation tools.","https://play.google.com/store/apps/details?id=com.codeway.aitutor"],
 Praktika:["AI avatar conversations across multiple languages with different accents.","https://play.google.com/store/apps/details?id=ai.praktika.android"],
 Speak:["Speaking-centered lessons with simulated conversations and speech feedback.","https://play.google.com/store/apps/details?id=com.selabs.speak"],
 Loora:["Personal English coach with conversational practice and feedback on language use.","https://play.google.com/store/apps/details?id=com.loora.app"],
 Retake:["Identity-focused photo retakes using a personalized AI model from uploaded photos.","https://play.google.com/store/apps/details?id=com.codespaceapps.you"],
 FaceApp:["Portrait and selfie retouching using face filters, hairstyle and appearance tools.","https://play.google.com/store/apps/details?id=io.faceapp"],
 Remini:["AI restoration and sharpening of low-quality photos, with portrait generation.","https://play.google.com/store/apps/details?id=com.bigwinepot.nwdn.international"],
 Facetune:["Photo and video retouching, including facial, hair and skin-tone editing.","https://play.google.com/store/apps/details?id=com.lightricks.facetune.free"],
 Cleanup:["Automatic duplicate and similar-photo detection, swipe sorting and video compression.","https://play.google.com/store/apps/details?id=com.storage.androidcleaner"],
 "Cleaner Kit":["Automatic photo and video suggestions, including duplicates, similar and blurry shots.","https://play.google.com/store/apps/details?id=phone.storage.cleaner.photo.cleanup"],
 "Clever Cleaner":["iPhone cleanup with duplicate detection, large videos and daily free usage limits.","https://apps.apple.com/us/app/clever-cleaner-ai-cleanup-app/id1666645584"],
 Swipewipe:["Month-by-month manual photo organization through keep/delete swipes.","https://play.google.com/store/apps/details?id=com.afternoonproducts.swipewipe"]
};
const LAB_TASKS={
 Learna:[["Onboarding","Access first beginner lesson"],["Correct response","Respond to a fixed valid prompt"],["Invalid response","Try silence and an intentionally wrong answer"],["Pricing","Locate trial terms and cancellation information"]],
 Retake:[["Onboarding","Reach generation flow with consented test image"],["Generation","Generate or edit using the same consented fixture and closest equivalent task; note differing input requirements"],["Output acceptance","Record identity preservation, edits and retry count"],["Pricing & privacy","Check terms, limits and deletion options"]],
 Cleanup:[["Scan","Use isolated synthetic library with known duplicates"],["Preview","Review suggested deletions against known ground truth"],["Safe deletion","Confirm only disposable duplicates removed"],["Pricing","Locate trial terms; do not activate purchase"]]
};
function getLab(){try{return JSON.parse(localStorage.getItem("qi-lab-v1")||"{}")}catch{return {}}}
function saveLab(d){try{localStorage.setItem("qi-lab-v1",JSON.stringify(d));return true}catch{return false}}
function labPage(){
 const app=state.labApp,group=groups().find(g=>g.name===app&&g.country==="us"),members=group.members,stored=getLab(),tasks=LAB_TASKS[app];
 const keys=members.flatMap(m=>tasks.map((t,i)=>app+"|"+m.name+"|"+i));const completed=keys.filter(k=>["pass","fail","blocked"].includes(stored[k]?.status)).length;
 const meta=stored[app+"|meta"]||{};
 return pageHead("Competitor test lab","Controlled device tests. Record actual outcomes rather than inferring performance from store descriptions.")+
 `<div class="exp-controls">${expSelect("lab-app","Product",Object.keys(APP_META).map(x=>[x,x]),app)}<div class="lab-progress"><strong>${completed} / ${keys.length}</strong><small>scenarios recorded on this device</small></div></div>`+
 panel("Public feature comparison","Developer-described capabilities from official listings reviewed Dec 19. Claims are not observed test outcomes.",`<div class="table-scroll"><table><thead><tr><th>Application</th><th>Advertised focus</th><th>Source</th></tr></thead><tbody>${members.map(m=>`<tr><td>${nameCell(m)}</td><td>${e(LISTING_CLAIMS[m.name][0])}</td><td>${link(LISTING_CLAIMS[m.name][1],"Official listing")}</td></tr>`).join("")}</tbody></table></div><div class="meta-note">Compare task-equivalent outcomes, not identical features. Swipewipe is a manual sorting alternative; Remini focuses on restoration. Retake may require a different number of input photos.</div>`)+
 panel("Test context","Use identical conditions, record differences and never purchase or delete personal originals.",`<div class="lab-meta">${[["device","Device / OS"],["market","Market"],["date","Test date"],["fixture","Fixture / task version"]].map(([k,l])=>`<label class="exp-filter"><span>${e(l)}</span><input data-lab-meta="${k}" value="${e(meta[k]||"")}" placeholder="${e(l)}" ${k==="date"?'type="date"':""}></label>`).join("")}</div><p class="meta-note">Results are stored in this browser only. Pass/fail/blocked are your observations, not the researcher's validated results. Record app version for each scenario in notes. ${link("https://github.com/thestcasa/cwcompetitor","Research repository")}</p>`)+
 panel("Scenario matrix","Open official listings, then enter only tests you actually execute.",`<div class="lab-members">${members.map(m=>`<section class="lab-member"><div class="lab-member-head">${nameCell(m)}<div>${m.listing?.url?link(m.listing.url,"App Store"):""} ${expCell(m.name,"us","android")?.url?link(expCell(m.name,"us","android").url,"Google Play"):""}</div></div>${tasks.map(([l,task],i)=>{const k=app+"|"+m.name+"|"+i,v=stored[k]||{};return `<div class="lab-task"><div><strong>${e(l)}</strong><p>${e(task)}</p></div><label><span class="sr-only">Outcome for ${e(m.name)} ${e(l)}</span><select data-lab-key="${e(k)}" data-lab-field="status">${[["unperformed","Not tested"],["pass","Pass"],["fail","Fail"],["blocked","Blocked"]].map(([k,l])=>`<option value="${k}" ${(v.status||"unperformed")===k?"selected":""}>${l}</option>`).join("")}</select></label><label><span class="sr-only">Observations</span><input data-lab-key="${e(k)}" data-lab-field="notes" placeholder="Version, elapsed time, observations" value="${e(v.notes||"")}"></label></div>`;}).join("")}</section>`).join("")}</div><div class="lab-actions"><button class="secondary" id="lab-export">Export recorded results ↓</button><span id="lab-save-status" role="status">No device outcomes are prefilled.</span></div>`);
}
function downloadJson(value,filename){const url=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:"application/json"}));const a=document.createElement("a");a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);}

function setRoute(){
 let hash;try{hash=decodeURIComponent(location.hash.slice(1)||"portfolio").split("/");}catch{hash=["portfolio"];}
 // Older explorer URLs remain valid bookmarks; they now open the same analytical views.
 if(hash[0]==="markets"){hash=Object.hasOwn(APP_META,hash[3])?[hash[3],hash[1],"competitors",hash[2]]:["portfolio",hash[1],hash[2]];}
 if(["monitor","classification","lab","methodology"].includes(hash[0]))hash=["research"];
 state.opportunityAnchor=null;
 if(hash[0]==="opportunities"){
  state.page="portfolio";state.country=canonicalMarket(hash[1]);state.platform=validPlatform(hash[2]);state.opportunityAnchor=Object.hasOwn(APP_META,hash[3])?hash[3]:"all";
 } else {
  state.page=Object.hasOwn(APP_META,hash[0])?"product":Object.hasOwn(RESEARCH_PAGES,hash[0])?hash[0]:"portfolio";
  if(state.page==="product"){
  state.app=hash[0];state.country=canonicalMarket(hash[1]);state.platform=validPlatform(hash[3]);state.tab=["overview","competitors","reviews","experiments"].includes(hash[2])?hash[2]:"overview";
  } else {
  state.country=canonicalMarket(hash[1]);state.platform=validPlatform(hash[2]);
  }
 }
 state.reviewApp="target";state.theme="all";state.search="";
}
function render(){
 const p=state.page;
 const count=selectedMarkets().length;$("#scope-summary").textContent=`${state.platform==="both"?"iOS + Android":state.platform==="ios"?"iOS":"Android"} · ${count} market${count===1?"":"s"}`;
 $("#breadcrumb").textContent=p==="product"?`Products / ${state.app} / ${scopeName(state.country)}`:RESEARCH_PAGES[p]?RESEARCH_PAGES[p]:state.opportunityAnchor?`Product opportunities / ${scopeName(state.country)}`:`Portfolio / ${scopeName(state.country)}`;
 $("#products").innerHTML=Object.entries(APP_META).map(([name,a])=>`<button class="nav-link ${p==="product"&&state.app===name?"active":""}" data-app="${name}" aria-current="${p==="product"&&state.app===name?"page":"false"}">${icon({id:a.id,name})}<span>${e(name)}<small class="nav-meta">${e(name==="Learna"?"Language learning":a.vertical.split(" · ")[0])}</small></span></button>`).join("");
 document.querySelectorAll("[data-page]").forEach(b=>{b.classList.toggle("active",b.dataset.page===p);b.setAttribute("aria-current",b.dataset.page===p?"page":"false");});
 $("#content").innerHTML=p==="portfolio"?portfolio():p==="research"?researchPage():product();
 $("#export").disabled=!(p==="portfolio"||p==="product");
}
let renderedHash=null;
function scrollToRouteTarget(){window.scrollTo({top:0});if(state.opportunityAnchor)$("#product-opportunities")?.scrollIntoView?.({block:"start"});}
function goRoute(route){
 const hash="#"+route;
 if(location.hash!==hash)location.hash=hash;
 setRoute();render();renderedHash=location.hash;scrollToRouteTarget();
}
function navigate(app,country=state.country,tab="overview",platform=state.platform){goRoute(routeFor("product",country,platform,app,tab));}
function exportCsv(){
 const cols=["metric_type","source","snapshot_date","product","app","market","platform","status","rating","rating_count","matched_n","negative_share","peer_gap","markets_covered","window_start","window_end","source_url"];
 const csv=[cols,...exportRows().map(r=>cols.map(k=>r[k]??""))].map(row=>row.map(v=>'"'+String(v??"").replaceAll('"','""')+'"').join(",")).join("\n");
 const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));
 const a=document.createElement("a");a.href=url;a.download=`quality-intelligence-${state.page==="product"?state.app.toLowerCase():"portfolio"}-${state.country}-${state.platform}.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
document.addEventListener("click",ev=>{
  if(ev.target.closest("#brand-home")){ev.preventDefault();goRoute(routeFor("portfolio"));return;}
  if(ev.target.closest(".skip")){ev.preventDefault();$("#content").focus();return;}
  const b=ev.target.closest("button");if(!b||!state.data)return;
  if(b.dataset.page){goRoute(routeFor(b.dataset.page));}
  else if(b.dataset.app){navigate(b.dataset.app,b.dataset.country||state.country,b.dataset.reviewTab||"overview",b.dataset.platform||state.platform);}
  else if(b.dataset.market){goRoute(routeFor(state.page,b.dataset.market));}
  else if(b.dataset.tab){navigate(state.app,state.country,b.dataset.tab);}
  else if(b.id==="scope-cancel"){cancelCustomMarkets();}
  else if(b.id==="scope-clear"){for(const checkbox of document.querySelectorAll('input[name="scope-country"]'))checkbox.checked=false;$("#scope-error").textContent="";}
  else if(b.id==="scope-apply"){const chosen=Array.from(document.querySelectorAll('input[name="scope-country"]:checked')).map(x=>x.value);if(!chosen.length){$("#scope-error").textContent="Select at least one market.";return;}goRoute(routeFor(state.page,chosen.join(",")));}
  else if(b.id==="lab-export"){downloadJson(getLab(),"quality-intelligence-device-tests.json");}
  else if(b.id==="export"){exportCsv();}
});
document.addEventListener("change",ev=>{
  const t=ev.target;
  if(t.id==="scope-market"){if(t.value==="custom"){showCustomMarkets();return;}goRoute(routeFor(state.page,t.value));return;}
  if(t.name==="scope-country"){$("#scope-error").textContent="";return;}
  if(t.id==="scope-platform"){state.semanticApp="all";goRoute(routeFor(state.page,state.country,t.value));return;}
  if(t.id==="hist-app"){state.histApp=t.value;goRoute(routeFor("monitor"));return;}
  if(t.id==="sem-app"){state.semanticApp=t.value;goRoute(routeFor("classification"));return;}
  if(t.id==="lab-app"){state.labApp=t.value;goRoute(routeFor("lab"));return;}
  if(t.dataset.labKey||t.dataset.labMeta){
    const d=getLab(),k=t.dataset.labKey||state.labApp+"|meta";d[k]=d[k]||{};
    d[k][t.dataset.labField||t.dataset.labMeta]=t.value;
    const ok=saveLab(d);if(t.dataset.labField==="status")render();
    $("#lab-save-status").textContent=ok?"Saved on this device.":"Local storage unavailable; result could not be saved.";return;
  }
  if(ev.target.id==="review-app"){state.reviewApp=ev.target.value;state.theme="all";state.search="";render();}
  if(ev.target.id==="theme"){state.theme=ev.target.value;const current=state.reviewApp==="target"?target(group()):group().members.find(m=>m.id===state.reviewApp);$("#review-results").innerHTML=reviewResults(current);}
});
document.addEventListener("keydown",ev=>{if(ev.key==="Escape"&&$("#scope-custom-panel")?.hidden===false){ev.preventDefault();cancelCustomMarkets();}});
document.addEventListener("input",ev=>{if(ev.target.id==="review-search"){state.search=ev.target.value;const current=state.reviewApp==="target"?target(group()):group().members.find(m=>m.id===state.reviewApp);$("#review-results").innerHTML=reviewResults(current);}});
window.addEventListener("hashchange",()=>{if(!state.data||location.hash===renderedHash)return;setRoute();render();renderedHash=location.hash;scrollToRouteTarget();});
async function init(){
  try{const response=await fetch("analysis.json");if(!response.ok)throw Error("HTTP "+response.status);state.data=await response.json();try{const expanded=await fetch("expansion.json");if(expanded.ok)state.expansion=await expanded.json();}catch{}await Promise.all([["research","research.json"],["history","history.json"],["opportunities","opportunities.json"],["coverageProbe","coverage_probe.json"]].map(async([key,url])=>{try{const response=await fetch(url);if(response.ok)state[key]=await response.json();}catch{}}));setRoute();render();renderedHash=location.hash;scrollToRouteTarget();}
  catch(error){$("#content").innerHTML=`<h1>Snapshot unavailable</h1><p class="sub">${e(error.message)}. Serve the dist directory over HTTP and verify analysis.json is present.</p>`;}
}
init();
