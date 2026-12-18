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
    experiment:"Randomize clearer paywall wording and show the storage-recovery preview before the purchase decision. Segment by market and acquisition channel.",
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
const marketName=c=>c==="all"?"US + UK":c==="us"?"US":"UK";
const windowText=g=>g.country==="all"?g.market_windows.map(w=>marketName(w.country)+": "+(w.start?isoShort(w.start)+"–"+isoShort(w.end):"No valid window")).join(" · "):g.window_start?isoShort(g.window_start)+" – "+isoShort(g.window_end)+", "+g.window_end.slice(0,4):"No valid common window";
const marketToggle=c=>`<div class="market-toggle" role="group" aria-label="App Store market">${[["all","Overall (US + UK)"],["us","United States"],["gb","United Kingdom"]].map(([id,label])=>`<button data-market="${id}" class="${c===id?"active":""}" aria-pressed="${c===id}">${label}</button>`).join("")}</div>`;
const isOverall=g=>g.country==="all";
const benchmarkMetric=(m,g)=>isOverall(g)?m.adjusted:m.matched;
const baselineLabel=g=>isOverall(g)?"Market-adjusted peer mean":"Equal-weight peer mean";
const marketWeights=g=>g.market_windows.map(w=>marketName(w.country)+" "+pct(w.weight)).join(" · ");
const listingValue=(m,g,key)=>isOverall(g)?m.markets.map(x=>marketName(x.country)+" "+(key==="rating"?x.listing?.rating?.toFixed(2)??"—":num(x.listing?.rating_count))).join(" / "):key==="rating"?m.listing?.rating?.toFixed(2)??"—":num(m.listing?.rating_count);
const listingLinks=(m,g)=>isOverall(g)?m.markets.map(x=>x.listing?.url?link(x.listing.url,marketName(x.country)):"").join(" · "):m.listing?.url?link(m.listing.url,"App Store"):"—";
const target=g=>g.members.find(m=>m.codeway);
const state={data:null, page:"portfolio", app:"Learna", country:"all", tab:"overview", reviewApp:"target", theme:"all", search:""};
const groups=()=>state.data.groups;
const group=()=>groups().find(g=>g.name===state.app&&g.country===state.country);
const icon=m=>ICONS.has(m.id)?`<img class="app-icon" src="assets/icons/${e(m.id)}.jpg" alt="" width="38" height="38">`:`<span class="app-icon icon-fallback" aria-hidden="true">${e(m.name.slice(0,1))}</span>`;
const status=g=>g.sufficient?(g.sparse?`<span class="status limited">Sparse market sample</span>`:`<span class="status">Benchmark eligible</span>`):`<span class="status limited">Insufficient sample</span>`;
const link=(url,label)=>`<a class="text-link" href="${safeURL(url)}" target="_blank" rel="noopener noreferrer">${e(label)}</a>`;
const stylePct=v=>Math.min(100,Math.max(0,Number(v)||0)).toFixed(3);
function panel(title,subtitle,body,extra=""){return `<section class="panel"><div class="panel-head"><div><h2>${e(title)}</h2>${subtitle?`<p class="sub">${e(subtitle)}</p>`:""}</div>${extra}</div>${body}</section>`;}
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
  return panel("Market breakdown","See the underlying storefront samples before interpreting the combined benchmark.",`<div class="table-scroll"><table><thead><tr><th>Market</th><th>Matched window</th><th class="num">Target n</th><th class="num">Target mix</th><th class="num">Target negative</th><th class="num">Peer mean</th><th class="num">Gap</th></tr></thead><tbody>${parts.map(({w,part})=>`<tr><td><button class="market-link" data-market="${w.country}">${marketName(w.country)}</button></td><td>${e(windowText(part))}</td><td class="num">${target(part).matched.n}</td><td class="num">${pct(w.weight)}</td><td class="num">${pct(target(part).matched.rate)}</td><td class="num">${pct(part.peer_mean)}</td><td class="num ${part.gap==null?"withheld":part.gap>0?"bad":"good"}">${pp(part.gap)}</td></tr>`).join("")}</tbody></table></div><div class="meta-note">Each market retains its own matched date window. Single-market benchmarks require 20 reviews for every app; the overall comparison requires 20 pooled per app and nonempty complete strata.</div>`);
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
  const grp=groups().filter(g=>g.country===state.country), strongest=grp.filter(g=>g.sufficient).sort((a,b)=>b.gap-a.gap)[0], eligible=grp.filter(g=>g.sufficient).length;
  return `<div class="page-head"><div><h1>Portfolio overview</h1><p class="sub">Compare public product feedback across three Codeway apps and nine selected competitors.</p></div>${marketToggle(state.country)}</div>
  <div class="overview-intro"><div class="overview-feature">${strongest?`<h2>${e(strongest.name)} · ${marketName(strongest.country)}: <span class="highlight">${pp(strongest.gap)}</span> vs peer mean</h2><p class="sub">${pct(target(strongest).matched.rate)} negative written reviews vs ${pct(strongest.peer_mean)} for ${isOverall(strongest)?"market-adjusted ":""}peers. ${target(strongest).matched.n} matched target reviews. The largest observed gap in this selected view.</p><button class="secondary" data-app="${e(strongest.name)}" data-country="${e(strongest.country)}">Inspect ${e(strongest.name)}</button>`:`<h2>No eligible peer benchmark</h2><p class="sub">Explore matched sample sizes and coverage for each application.</p>`}</div><section class="panel overview-sample"><h3>Full pilot coverage</h3><dl><dt>Review observations</dt><dd>${num(state.data.stats.observations)}</dd><dt>Applications</dt><dd>${new Set(grp.flatMap(g=>g.members.map(m=>m.id))).size}</dd><dt>Storefronts</dt><dd>2</dd><dt>Successful page fetches</dt><dd>${state.data.stats.ok}/${state.data.stats.pages}</dd><dt>Eligible in selected view</dt><dd>${eligible}/${grp.length}</dd><dt>Listing snapshots</dt><dd>${state.data.stats.listing_snapshots}</dd></dl></section></div>
  ${panel("Matched comparison matrix",state.country==="all"?"US + UK pooled counts, with peer rates adjusted to each target’s country mix.":"The same storefront and date window for each product and its three peers.",`<div class="table-scroll"><table><thead><tr><th>Application</th><th>Market</th><th>Window</th><th class="num">Matched n</th><th class="num">Negative share</th><th class="num">Peer mean</th><th class="num">Gap</th><th>Evidence</th></tr></thead><tbody>${[...grp].sort((a,b)=>Object.keys(APP_META).indexOf(a.name)-Object.keys(APP_META).indexOf(b.name)||a.country.localeCompare(b.country)*-1).map(g=>`<tr><td><button class="nav-link" style="background:none;color:var(--ink);padding:0;min-height:auto;width:auto" data-app="${e(g.name)}" data-country="${e(g.country)}">${nameCell(target(g))}</button></td><td>${marketName(g.country)}</td><td>${e(windowText(g))}</td><td class="num">${target(g).matched.n}</td><td class="num">${pct(target(g).matched.rate)}</td><td class="num">${pct(g.peer_mean)}</td><td class="num ${g.gap==null?"withheld":g.gap>0?"bad":"good"}">${e(pp(g.gap))}</td><td>${status(g)}</td></tr>`).join("")}</tbody></table></div><div class="meta-note">Each gap is local to its peer group and matched dates. Negative means a 1- or 2-star written review. Overall covers only the two sampled storefronts, not global reviews.</div>`)}
  <div class="grid-even section-gap">${panel("How this fits Codeway","Publicly described organizational model",`<div class="product-profile"><p>Product verticals own their category. HQ Tech provides shared capabilities in data, AI and infrastructure. This prototype explores an external-signal layer that could complement those internal systems, not replace them.</p><p>${link(SOURCES[0][1],SOURCES[0][0])}</p></div>`)}${panel("A shared data opportunity","A practical extension, not an existing internal implementation",`<div class="product-profile"><p>Codeway reports approximately 6 TB of events per day via its SDK, Dataflow, BigQuery and Looker. Join public issue trends to internal aggregated product outcomes by app, storefront, date, and release.</p><p>${link(SOURCES[1][1],SOURCES[1][0])}</p></div>`)}</div>`;
}
function product(g){
  const t=target(g), a=APP_META[g.name], m=t.matched;
  const tabs=[["overview","Overview"],["competitors","Competitors"],["reviews","Review evidence"],["experiments","Experiments"]];
  const head=`<div class="page-head"><div class="headline">${icon(t)}<div><h1>${e(t.name)}</h1><p class="sub">${e(a.vertical)} · ${e(a.model)}</p></div></div>${marketToggle(g.country)}</div><div class="tabs" role="group" aria-label="Analysis section">${tabs.map(([id,label])=>`<button data-tab="${id}" aria-pressed="${state.tab===id}" class="${state.tab===id?"active":""}">${label}</button>`).join("")}</div>`;
  if(state.tab==="competitors")return head+insight(g)+panel(isOverall(g)?"Market-adjusted competitive benchmark":"Competitive benchmark",windowText(g),chart(g))+ (isOverall(g)?`<div class="section-gap">${marketBreakdown(g)}</div>`:"")+ `<div class="section-gap">${panel("Peer products","Positioning based on public product listings; not a hands-on feature audit.",peerTable(g,true))}</div><div class="section-gap">${panel("Coverage and sample limits","Fetched review ranges differ because reviews arrive at different rates.",coverageTable(g))}</div>`;
  if(state.tab==="reviews")return head+`<div class="grid-even">${panel("Negative review themes",`${m.negative} negative reviews for ${t.name} · ${windowText(g)}`,themes(t))}${panel("Rating distribution",`${m.n} matched written reviews`,starDistribution(t))}</div><div class="section-gap">${reviewPanel(g)}</div><div class="section-gap">${panel("App release lens","Recent fetched reviews, grouped by the version reported by each reviewer.",versions(t))}</div>`;
  if(state.tab==="experiments")return head+profile(g)+`<div class="grid-even section-gap">${panel("Proposed internal validation","Hypothesis, experiment and required instrumentation",`<div class="research-card"><h3>${e(a.hypothesis)}</h3><p>${e(a.experiment)}</p><dl><dt>Primary metric</dt><dd>${e(a.metric)}</dd><dt>Guardrails</dt><dd>${e(a.guardrail)}</dd><dt>Event contract</dt><dd><code>${e(a.events)}</code></dd></dl></div>`)}${panel("Interview question","Specific to product strategy and shared data infrastructure",`<div class="research-card"><h3>${e(a.question)}</h3><p>Investigate using internal anonymous aggregated events. Public review evidence cannot establish user-level attribution or revenue effects.</p></div>`)}</div><div class="section-gap">${panel("Suggested data path","Production concept, not part of the deployed prototype",`<div class="flow"><div><b>External signals</b>App Store snapshots and review themes</div><span>→</span><div><b>Warehouse</b>App, market, day, version aggregates</div><span>→</span><div><b>Internal outcomes</b>Curated product event marts</div><span>→</span><div><b>Product teams</b>Experiment design and monitoring</div></div>`)}</div>`;
  return head+insight(g)+`<div class="metrics">${metric(isOverall(g)?"Store ratings by market":"Store listing rating",listingValue(t,g,"rating"),listingValue(t,g,"rating_count")+" historical ratings",isOverall(g)?"small":"")}${metric("Negative written-review share",pct(m.rate),`${m.negative} of ${m.n} matched reviews`)}${metric(baselineLabel(g),pct(g.peer_mean),g.sufficient?(isOverall(g)?marketWeights(g):"Three selected peers"):"Peer benchmark withheld",g.sufficient?"":"withheld")}${metric("Gap vs peer mean",pp(g.gap),g.sufficient?windowText(g):"Minimum n not met",g.gap==null?"small withheld":g.gap>0?"bad":"good")}</div>
    <div class="grid-2"><div class="stack">${panel(isOverall(g)?"Market-adjusted negative review share":"Negative written-review share",windowText(g),chart(g))}${panel("App Store comparison","Listing metadata and matched sample size.",peerTable(g))}</div><div class="stack">${panel("What negative reviews mention",`${m.negative} negative reviews · ${marketName(g.country)}`,themes(t))}${profile(g)}</div></div>${isOverall(g)?`<div class="section-gap">${marketBreakdown(g)}</div>`:""}`;
}
function coverageTable(g){return `<div class="table-scroll"><table><thead><tr><th>App</th>${isOverall(g)?"<th>Market</th>":""}<th>Fetched start</th><th>Fetched end</th><th class="num">All fetched n</th><th class="num">Matched n</th><th>Pages</th></tr></thead><tbody>${g.members.flatMap(m=>(isOverall(g)?m.markets:[m]).map(x=>`<tr><td>${nameCell(m)}</td>${isOverall(g)?`<td>${marketName(x.country)}</td>`:""}<td>${e(x.coverage_start??"—")}</td><td>${e(x.coverage_end??"—")}</td><td class="num">${x.full.n}</td><td class="num">${x.matched.n}</td><td>${x.fetch_complete?"Complete":"Incomplete"}</td></tr>`)).join("")}</tbody></table></div><div class="meta-note">The earliest returned date for each app is excluded from the common window to avoid a partially covered day. Windows are capped at 30 days.</div>`;}
function reviewPanel(g){
  const current=state.reviewApp==="target"?target(g):g.members.find(m=>m.id===state.reviewApp)||target(g);
  const tags=[...new Set(current.evidence.map(x=>x.theme))];
  return panel("Review evidence","Bounded, anonymized examples from the matched sample. Themes are not a validated classifier.",`<div class="filters"><label for="review-app">App</label><select id="review-app"><option value="target">${e(g.name)}</option>${g.members.filter(m=>!m.codeway).map(m=>`<option value="${e(m.id)}" ${state.reviewApp===m.id?"selected":""}>${e(m.name)}</option>`).join("")}</select><label for="theme">Theme</label><select id="theme"><option value="all">All themes</option>${tags.map(tag=>`<option ${state.theme===tag?"selected":""} value="${e(tag)}">${e(tag)}</option>`).join("")}</select><input id="review-search" type="search" placeholder="Search examples" aria-label="Search review examples" value="${e(state.search)}"></div><div id="review-results">${reviewResults(current)}</div>`);
}
function reviewResults(member){
  const map=new Map();
  member.evidence.forEach(cat=>cat.reviews.forEach(r=>{const old=map.get((r.country||"")+r.review_id);if(old)old.themes.add(cat.theme);else map.set((r.country||"")+r.review_id,{...r,themes:new Set([cat.theme])});}));
  const q=state.search.toLowerCase(), rows=[...map.values()].filter(r=>(state.theme==="all"||r.themes.has(state.theme))&&(!q||r.snippet.toLowerCase().includes(q)||[...r.themes].some(t=>t.toLowerCase().includes(q)))).sort((a,b)=>b.date.localeCompare(a.date));
  return rows.length?rows.map(r=>`<article class="review"><div class="review-head"><span class="rating">${r.rating} / 5 stars</span><span>${e(r.date)}</span>${r.country?`<span>${marketName(r.country)}</span>`:""}<span>v${e(r.version||"unknown")}</span>${[...r.themes].map(t=>`<span class="tag">${e(t)}</span>`).join("")}</div><p>“${e(r.snippet)}”</p>${link(r.url,"Source feed (live)")}</article>`).join(""):`<p class="empty">No included examples match these filters. This does not imply the issue is absent.</p>`;
}
function methodology(){
  const d=state.data;
  return `<div class="page-head"><div><h1>Data & methodology</h1><p class="sub">Reproducible external evidence, with limitations explicit.</p></div></div><div class="metrics">${metric("Observations",num(d.stats.observations),"Distinct app / market / review IDs")}${metric("Feeds fetched",d.stats.ok+"/"+d.stats.pages,"4 pages per product and market")}${metric("Listing snapshots",num(d.stats.listing_snapshots),"12 apps × 2 storefronts")}${metric("Ingestion run",d.run.run_id,"Completed Dec 18, 2026","small")}</div>
  ${panel("Data lineage","Python · SQLite · static JSON dashboard",`<div class="flow"><div><b>Collect</b>Apple RSS and Lookup APIs; retry and record page lineage</div><span>→</span><div><b>Normalize</b>SQLite, run observations, review IDs and app metadata</div><span>→</span><div><b>Analyze</b>Common complete window, negative share, keyword themes</div><span>→</span><div><b>Serve</b>Versioned research snapshot, no runtime credentials</div></div><div class="meta-note">The dataset is frozen at the pilot run, not a live feed. The SQL-backed aggregation is reproducible from a derived archive of dates, ratings, versions and theme flags; full review text is not included in the public repository.</div>`)}
  <div class="grid-even section-gap">${panel("Comparison rules","Conservative by design",`<div class="product-profile"><ul class="plain-list"><li>Only the same storefront and common date range; last full UTC day before collection.</li><li>Exclude potentially partial first fetched day and cap the comparison at 30 days.</li><li>At least 20 matched reviews for every app and complete page fetches; otherwise withhold peer rates and gap.</li><li>Negative review = rating of 1 or 2 stars. Peer mean = arithmetic mean of three peer proportions.</li><li>Overall combines US and UK matched counts, with 20 pooled reviews per app, complete fetches and at least one matched review per app in each market. Sparse market strata are flagged.</li><li>Adjusted peer share = US share × target US weight + UK share × target UK weight. Each weight is the target’s share of pooled matched observations. Peer mean gives each peer equal weight; listing ratings stay separate.</li><li>Single-market Wilson intervals and overall weighted, Bonferroni-adjusted Wilson bounds describe approximate sampling uncertainty, not reviewer selection.</li></ul></div>`)}${panel("What we cannot infer","Important for decision-making",`<div class="product-profile"><ul class="plain-list"><li>Reviews are self-selected and are not estimates of retention, satisfaction, churn or revenue.</li><li>Review-date coverage may be affected by feed pagination, edits and sorting behavior.</li><li>Matched dates do not align acquisition cohorts, pricing, countries outside US/UK or release exposure.</li><li>Themes are multi-label keyword matches, not a validated sentiment or root-cause model.</li><li>The outputs propose hypotheses. Validate them with internal events and experiments.</li></ul></div>`)}</div>
  <div class="section-gap">${panel("Research sources","Company and partner claims are separated from the pilot measurements.",`<div class="source-list">${SOURCES.map(([title,url,detail])=>`<div>${link(url,title)}<p>${e(detail)}</p></div>`).join("")}</div>`)}</div>`;
}
function setRoute(){
  const hash=decodeURIComponent(location.hash.slice(1)||"portfolio").split("/");
  state.page=hash[0]==="methodology"?"methodology":Object.keys(APP_META).includes(hash[0])?"product":"portfolio";
  if(state.page==="product"){state.app=hash[0];state.country=["all","us","gb"].includes(hash[1])?hash[1]:"all";state.tab=["overview","competitors","reviews","experiments"].includes(hash[2])?hash[2]:"overview";}
  if(state.page==="portfolio")state.country=["all","us","gb"].includes(hash[1])?hash[1]:"all";
  state.reviewApp="target";state.theme="all";state.search="";
}
function render(){
  const p=state.page,g=p==="product"?group():null;
  $("#breadcrumb").textContent=p==="product"?`Products / ${state.app} / ${marketName(state.country)}`:p==="methodology"?"Data & methodology":`Portfolio overview / ${marketName(state.country)}`;
  $("#products").innerHTML=Object.entries(APP_META).map(([name,a])=>`<button class="nav-link ${p==="product"&&state.app===name?"active":""}" data-app="${name}" aria-current="${p==="product"&&state.app===name?"page":"false"}">${icon({id:a.id,name})}<span>${e(name)}<small class="nav-meta">${e(name==="Learna"?"Language learning":a.vertical.split(" · ")[0])}</small></span></button>`).join("");
  document.querySelectorAll("[data-page]").forEach(b=>{b.classList.toggle("active",b.dataset.page===p);b.setAttribute("aria-current",b.dataset.page===p?"page":"false");});
  $("#content").innerHTML=p==="portfolio"?portfolio():p==="methodology"?methodology():product(g);
  $("#export").disabled=p==="methodology";
}
function navigate(app,country="all",tab="overview"){location.hash=[app,country,tab].join("/");}
function exportCsv(){
  const selected=state.page==="product"?[group()]:groups().filter(g=>g.country===state.country);
  const head=["run_id","app","storefront","target","window_start","window_end","matched_n","negative_count","negative_share","listing_rating","listing_rating_count","benchmark_eligible","peer_mean","gap","adjusted_share","sparse_market","matched_n_us","matched_n_gb","us_window_start","us_window_end","gb_window_start","gb_window_end","target_weight_us","target_weight_gb","listing_rating_us","listing_rating_gb","listing_rating_count_us","listing_rating_count_gb"];
  const records=selected.flatMap(g=>g.members.map(m=>{
    const us=m.markets?.find(x=>x.country==="us"),gb=m.markets?.find(x=>x.country==="gb"),uw=g.market_windows?.find(w=>w.country==="us"),gw=g.market_windows?.find(w=>w.country==="gb");
    return [state.data.run.run_id,m.name,g.country,m.codeway,g.window_start,g.window_end,m.matched.n,g.sufficient||m.codeway?m.matched.negative:"",g.sufficient||m.codeway?m.matched.rate:"",m.listing?.rating,m.listing?.rating_count,g.sufficient,g.peer_mean,m.codeway?g.gap:"",isOverall(g)&&(g.sufficient||m.codeway)?m.adjusted?.rate:"",g.sparse??false,us?.matched.n,gb?.matched.n,uw?.start,uw?.end,gw?.start,gw?.end,uw?.weight,gw?.weight,us?.listing?.rating,gb?.listing?.rating,us?.listing?.rating_count,gb?.listing?.rating_count];
  }));
  const csv=[head,...records].map(row=>row.map(v=>'"'+String(v??"").replaceAll('"','""')+'"').join(",")).join("\n");
  const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));
  const a=document.createElement("a");a.href=url;a.download=`quality-intelligence-${state.page==="product"?state.app.toLowerCase()+"-"+state.country:"portfolio-"+state.country}.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
document.addEventListener("click",ev=>{
  const b=ev.target.closest("button");if(!b||!state.data)return;
  if(b.dataset.page){location.hash=b.dataset.page==="portfolio"?"portfolio/"+state.country:b.dataset.page;}
  else if(b.dataset.app){navigate(b.dataset.app,b.dataset.country||state.country);}
  else if(b.dataset.market){if(state.page==="portfolio")location.hash="portfolio/"+b.dataset.market;else navigate(state.app,b.dataset.market,state.tab);}
  else if(b.dataset.tab){navigate(state.app,state.country,b.dataset.tab);}
  else if(b.id==="export"){exportCsv();}
});
document.addEventListener("change",ev=>{
  if(ev.target.id==="review-app"){state.reviewApp=ev.target.value;state.theme="all";state.search="";render();}
  if(ev.target.id==="theme"){state.theme=ev.target.value;const current=state.reviewApp==="target"?target(group()):group().members.find(m=>m.id===state.reviewApp);$("#review-results").innerHTML=reviewResults(current);}
});
document.addEventListener("input",ev=>{if(ev.target.id==="review-search"){state.search=ev.target.value;const current=state.reviewApp==="target"?target(group()):group().members.find(m=>m.id===state.reviewApp);$("#review-results").innerHTML=reviewResults(current);}});
window.addEventListener("hashchange",()=>{if(!state.data)return;setRoute();render();window.scrollTo({top:0});});
async function init(){
  try{const response=await fetch("analysis.json");if(!response.ok)throw Error("HTTP "+response.status);state.data=await response.json();setRoute();render();}
  catch(error){$("#content").innerHTML=`<h1>Snapshot unavailable</h1><p class="sub">${e(error.message)}. Serve the dist directory over HTTP and verify analysis.json is present.</p>`;}
}
init();
