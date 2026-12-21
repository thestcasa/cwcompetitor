## December 20 product-first presentation

The [portfolio homepage](https://cwcompetitor.onrender.com/#portfolio/all/both) leads with scope-aware product signals, proposed validation and a measurable outcome for each product. Retake's cross-store gap uses the selected markets; Cleanup's archived UK iOS billing evidence appears only when UK and iOS are included; Learna's feedback evaluation is explicitly a hypothesis. The detailed product opportunities remain available. Research navigation and secondary tables are collapsed by default, with competitor and review evidence expanded on their dedicated tabs. No datasets, eligibility gates, exports or methodology changed. The automated route test also checks all 189 homepage market/platform selections and their disclosure defaults.

## December 20 unified market analysis

[Open unified dashboard](https://cwcompetitor.onrender.com/#portfolio/all/both). Select all six tracked markets, a country, a regional preset or any custom market subset, then choose iOS, Android or both. The portfolio and product views share the same selection; previous explorer URLs remain valid. Multi-market listing gaps are equal-country averages with identical peer sets and complete selected-market coverage required. Approved historical written reviews remain dated and country/platform-scoped within the same views, while fresh candidate data stays quarantined. See [V4 audit](AUDIT_V4.md) for collection probe, scope semantics and validation.

# Cross-App Quality Intelligence

An independent, evidence-led product-observability prototype for Codeway's Learna, Retake and Cleanup, with nine selected competitors. It is not an official Codeway product and has no access to internal company data.

## December 19 expansion — Market & platform explorer

The dashboard now includes [Market & platform explorer](https://cwcompetitor.onrender.com/#markets/all/both/all), a dated snapshot of 12 product/peer identities, six requested markets (US, UK, DE, FR, ES, IT), and two stores. It contains **138 verified listing snapshots**: 72 Apple and 66 Google Play; six Clever Cleaner Android cells are explicitly unmapped. The original December 18 written-review pilot remains independent. A descriptive listing-rating gap compares each target with the same verified peer identities on both stores and requested market (minimum two peers, equal product weights); Cleanup excludes Clever Cleaner on both sides. Google Play public listing rating/count/download band are distinct historical metrics: no Android written-review benchmark or pooled store rating is inferred. Publicly selected review-card appearances are not a representative sample.

The new Apple RSS run returned 1,931 distinct written-review observations, but only 40 of 288 requested pages were nonempty and 24 app-market cells had pagination holes. The fresh review candidate is quarantined from benchmarking; all 18 expanded matched-review groups are withheld. The archived pilot was re-audited with a contiguous-prefix check, finding a Remini US gap outside the matched comparison period. Existing benchmark results are unchanged. See [AUDIT.md](AUDIT.md) for before/after findings, limitations and validation.

Build the reproducible expanded summary without credentials or network access:

```bash
python -m quality_intel.expansion --archive data/expansion_snapshot.json.gz --out dist/expansion.json
```

Collect a new candidate on a private machine with network access:

```bash
python scripts/refresh_expansion.py --private-db /private/reviews.sqlite --candidate-dir /private/candidates
```

The GitHub Actions workflow `Daily research candidate` is configured for 04:17 UTC daily, with manual dispatch support, read-only repository permissions and 30-day derived candidate artifact retention. It does not update the dashboard automatically; review data quality and promote a new snapshot explicitly. Hosted runners are ephemeral; use the persistent private runner for incremental raw upserts. No raw database is uploaded. The cross-store adapter uses public listing JSON-LD only; authorized/ licensed recent Android review data is still needed for matched-window cross-platform comparisons. New European language keyword rules are exploratory, not independently validated.

## Pilot results

The archived December 18, 2026 pilot contains **4,479 distinct written-review observations**, 24 App Store listing snapshots, 96 successful RSS page fetches, 12 apps and two storefronts (US and UK).

| Product / market | Negative written-review share | Equal-weight peer mean | Gap |
|---|---:|---:|---:|
| Learna overall (US + UK) | 16/231 (6.9%) | Withheld | Insufficient peer sample |
| Retake overall (US + UK) | 25/88 (28.4%) | 50.9% | -22.5 pp (sparse UK) |
| Cleanup overall (US + UK) | 84/271 (31.0%) | 19.8% | +11.2 pp |
| Learna US | 13/181 (7.2%) | Withheld | Insufficient peer sample |
| Learna UK | 3/50 (6.0%) | Withheld | Insufficient peer sample |
| Retake US | 24/84 (28.6%) | 50.5% | -21.9 pp |
| Retake UK | 1/4 (25.0%) | Withheld | Insufficient sample |
| Cleanup US | 40/187 (21.4%) | 19.1% | +2.2 pp |
| Cleanup UK | 44/84 (52.4%) | 21.2% | +31.2 pp |

Overall peer means are standardized to each target’s observed country mix; the US and UK rows are unadjusted within-market benchmarks. These are matched-window written-review proportions, not estimates of user satisfaction or causal product quality. Each comparison uses its own common date range; comparisons across markets and categories have different samples. With the refined keyword rules, Cleanup UK's 29 billing-keyword matches among 44 negative reviews support an investigation of monetization friction, not a diagnosis. The broadly matched UK gap is +31.2 pp, but the UK target has only 10 reviews on the exact six US dates; the equal-date UK peer benchmark is therefore withheld. Overall gap bounds span zero, so the positive observed gap is directional.

## Run locally

Requires Python 3.11+ and Node.js for the optional static validation. No runtime third-party packages.

```bash
python scripts/restore_snapshot.py
python -m unittest discover -s tests -v
python -m quality_intel.analyze --run-id dbcd75768024
node scripts/validate.mjs
python -m http.server 8000 --directory dist
```

Open http://localhost:8000. Both deployed snapshots are frozen; the candidate workflow does not promote them automatically.

To collect another research run (requires internet access; does not replace prior run observations):

```bash
python -m quality_intel.ingest --db data/raw.sqlite --countries us gb --pages 4 --workers 6
python -m quality_intel.analyze --db data/raw.sqlite --run-id <new-run-id> --out output/new-analysis.json
```

Review quality and coverage before promoting a new snapshot. The dashboard and deployment checks are pinned to this pilot; update the visible date, validation expectations and reviewed findings for another run. A private candidate refresh runner supports daily scheduling without automatic promotion:

```bash
python scripts/refresh_candidate.py --private-db /private/reviews.sqlite --candidate-dir /private/candidates
# Example scheduler: daily at 04:00 UTC on a persistent private machine.
# 0 4 * * * cd /path/to/cwcompetitor && python scripts/refresh_candidate.py --private-db /private/reviews.sqlite --candidate-dir /private/candidates
```

The runner persists incremental raw observations, archives a candidate and run manifest, quarantines incomplete fetches/listing coverage, and never modifies the deployed pilot. The legacy private pilot runner is unscheduled; the separate expanded candidate workflow is configured in GitHub Actions. Repeated successful collection history is not yet available. Run with `--pages 8` for broader coverage where the feed supports it. The analysis CLI supports `--window-days 1..30`, while the UI presents the pilot matched window and same-date country sensitivity.

## Architecture

- `quality_intel/ingest.py`: Apple public review RSS and iTunes Lookup with retry/backoff, idempotent upserts, run lineage, and fetch status.
- `data/pilot.sqlite.gz`: public, derived run observations with hashed IDs, ratings, version/date, precomputed keyword flags, and bounded, manually reviewed excerpts. Full original review text and original review IDs are not included. Decompress with the restore script. The original source database is retained in the private pilot project.
- The collector can build a separate private raw database; raw databases are ignored by Git. Classification can be rerun on private raw text, while the public derivative reproduces aggregation from retained theme flags.
- `quality_intel/analyze.py`: date-aligned comparisons, negative share and counts, Wilson intervals, theme counts, release-level summaries and selected bounded evidence.
- `dist/`: responsive dependency-free dashboard with a unified portfolio and product-opportunity view, product/storefront navigation (overall, US and UK), peer profiles, competitive friction, gap uncertainty, peer-selection sensitivity, review-date timeline, review evidence filters, and CSV export. No database or credentials are served publicly.
- `tests/`: deterministic metric tests, SQLite integrity and snapshot consistency tests. `scripts/validate.mjs`: deploy-time asset validation.

## Render deployment

Use a **Static Site**, not an always-running web service. Configure branch `main`, build command `node --check dist/app.js && node scripts/validate.mjs`, and publish directory `dist`. Hash-based client navigation needs no rewrite rules. No secrets or environment variables are required. The repository is public; no raw review database, credentials, or internal Codeway data are included. The static publish directory contains only the dashboard and its derived snapshot.

## Method and limitations

Reviews are self-selected and can be edited. The feed is a bounded most-recent window, not a random sample. To compare products, the pipeline uses the intersection of full UTC dates observed in each feed, a 30-day cap, successful page fetches and a minimum of 20 reviews per product. The negative share is the fraction rated one or two stars, and the peer mean gives each of three peers equal weight. The default overall view pools the disjoint US and UK observations in their own matched windows. Peer rates are directly standardized using the target's observed market shares as fixed weights (e.g. Cleanup 69.0% US and 31.0% UK). The target's pooled rate equals its standardized rate. The equal-product-weight mean then averages standardized peer rates, not pooled raw peer proportions. Overall eligibility requires complete, nonempty market strata and at least 20 combined reviews per product. Any stratum below 20 is flagged as sparse. The chart uses weighted bounds from approximate Bonferroni-adjusted Wilson intervals for the strata, while single-market estimates use ordinary 95% Wilson intervals. These bounds describe sampling uncertainty only, not selection bias, and are not formal significance tests. Overall is not a global estimate. Themes use explainable regexes; overlaps are expected, unmatched reviews remain visible.

App Store listing ratings are separate historical aggregates. Version group comparisons are observational and may reflect timing and reviewer selection. Public reviews cannot establish causation, internal user-level attribution, retention or revenue. The proposed internal experiments are hypotheses.

## Benchmark diagnostics

- Issue incidence = 1–2 star reviews matching a theme / all matched written reviews; overall rates are directly standardized using target market weights, while counts remain pooled.
- Approximate joint 95% gap bounds combine Bonferroni-adjusted Wilson intervals across all app-market cells using fixed target weights. They are conservative and conditional on a binomial sampling model. Selection bias is not corrected.
- Leave-one-peer-out analysis reports the gap against each alternative two-peer mean.
- Same-date market sensitivity restricts both countries to their common full dates. If any app has fewer than 20 reviews, the country-specific peer benchmark is withheld. This is intentionally not a new global estimate.
- Calendar timeline uses only observations in the matched window. A day without captured reviews is not proof of no actual reviews. This is not monitoring across ingestion runs.

## Classification audit

The billing keyword rule was extended to recognize additional language and paid-feature expressions. A stratified random 36-review development sample and disjoint 34-review holdout were annotated by a single AI-assisted reviewer for explicit billing/subscription mentions (not human gold labels). Held-out rule v2 precision was 12/13 = 92.3%, recall 12/17 = 70.6%, versus 11/12 = 91.7% and 11/17 = 64.7% for v1. The reference does not validate the other themes; remaining false negatives and selection bias are explicit limitations. The hashed sample IDs, reference labels and predictions are in `data/classification_audit.json`. No original full text is published. `scripts/reclassify_snapshot.py` recomputes flags from the separately retained private database without altering reviewed snippets; individual evidence cards display all matching labels, not just the themes for which an example was selected.

The Experiments views include controlled hands-on evaluation protocols; these are proposed exercises, not completed app tests. Cleanup's two design changes are separated to avoid confounding.

## Research and provenance

The original pilot from 18 December 2026 was recovered, including its source, run ID and private database. The public derivative removes raw text and keeps only manually inspected, bounded excerpts and derived theme flags; aggregation remains reproducible but full-text classification cannot be audited from the public artifact alone. The redesign rebuilt the presentation rather than inventing additional review data. Product context draws from:

- [Codeway: Six companies, one HQ](https://www.codeway.co/blog/six-companies-one-hq)
- [Codeway: Shared data and platform infrastructure](https://www.codeway.co/blog/six-weeks-to-a-launch-the-platform-underneath)
- [ElevenLabs: Learna voice A/B experiment](https://elevenlabs.io/blog/codeway)
- [Codeway: Learna and Retake product strategies](https://www.codeway.co/productmeetup)
- [Codeway: Cleanup attribution](https://www.codeway.co/blog/what-unified-attribution-changed-about-scaling-cleanup)
- [Apple Search API](https://performance-partners.apple.com/search-api) and [example RSS feed](https://itunes.apple.com/us/rss/customerreviews/page=1/id=6478287397/sortby=mostrecent/json)

Peer product positioning is based on public App Store listings, linked in the interface. Company and partner claims are attributed and not independently replicated. App icons identify products and remain the property of their respective owners.

## V3 research workflows (19 December 2026)

The public dashboard now integrates **Product opportunities** into the portfolio overview, alongside **Source health & history**, **Review intelligence**, and **Competitor test lab**. Opportunity details use progressive disclosure and legacy opportunity URLs continue to open the merged section. These extend, rather than replace, the Dec 18 review pilot and Dec 19 listing snapshot. The UK/US pilot remains separate from the six-market expanded discovery dataset. See [final audit](AUDIT_V3.md).

### Authorized review import

The Google Play Android Publisher Reviews API and Apple App Store Connect API require permission for the relevant developer apps. Public Google Play listing pages are used only for aggregate listing metadata and selected visible review cards; bulk-review endpoints are not collected. For competitors use a licensed provider export (e.g. AppTweak where licensed) or an explicitly authorized export. No vendor account or key has been provided. Provider data must be checked for licensing, geographic attribution and completeness before promotion.

The private adapter ingests a normalized UTF-8 CSV with these exact required columns:

```csv
review_id,app,platform,market,language,posted_at,updated_at,rating,title,body
```

The example manifest below is a **template**, not a real authorization or data record. Use actual access basis and export timestamp. Set permission_confirmed only after verifying permission. If the provider exposes language rather than storefront, set geography to device_language, leave market blank, and keep language separately. Never infer reviewer country from language or listing request.

```json
{
  "provider": "YOUR_AUTHORIZED_PROVIDER",
  "access_basis": "EDIT_WITH_ACTUAL_LICENSE_OR_ACCOUNT_PERMISSION",
  "permission_confirmed": false,
  "geography": "device_language",
  "exported_at": "2026-12-19T00:00:00Z"
}
```

```bash
python -m quality_intel.authorized --csv /private/export.csv \
  --manifest /private/manifest.json --private-db /private/reviews.sqlite \
  --summary /private/import-summary.json
```

The adapter validates the entire input before writing, hashes source review identity, upserts only non-stale edits, rejects unknown package mappings and unsafe geography, and refuses a private raw DB inside the repo. It exports counts, not raw text. Comparison eligibility is explicitly false until window coverage and provenance are verified. No paid integration or bulk access is activated by this code.

Primary source references:
- Google Play Developer API: https://developers.google.com/android-publisher/api-ref/rest/v3/reviews/list
- App Store Connect customer reviews: https://developer.apple.com/documentation/appstoreconnectapi/customer-reviews
- Google Play crawler policy: https://play.google.com/robots.txt
- AppTweak API: https://developers.apptweak.com/

### Contextual annotation and quality gate

The fixed iOS sample is 62 unique 1–2-star observations, stratified at up to four per vertical/storefront, seed 27. The Android sample is the 22 unique selected visible negative cards from the second listing fetch (36 total unique visible IDs across 198 appearances). These cards are not recent or country-representative. The annotation is directly AI-assisted and multi-label, with a customer journey label; one annotator, no independent human gold set. The frozen V2 keyword system is a baseline measured against that reference across seven common themes. Additional semantic labels distinguish marketing expectations, ad interruption, support/recovery, missing features and unspecified complaints. No classifier performance is claimed for a model that was not tested.

For new authorized private normalized records (JSON array, each with hashed 24-character hex id, app, vertical, rating, title, body, and optional storefront), prepare an annotation batch for an approved model or human annotator, and import its structured JSON array response. No automated upload or external API call occurs:

```bash
python -m quality_intel.semantic prepare --source ios --rows /private/rows.json --out /private/task.json
python -m quality_intel.semantic import --source ios --rows /private/rows.json --response /private/response.json --out /private/derived.json
```

The model response must map exactly one id to labels and journey from the provided taxonomy; unexpected fields, labels, duplicate or omitted IDs fail closed. Only derived records and aggregate evaluation statistics can be published. To reproduce the Apple sample when the private raw expansion DB is available:

```bash
python scripts/semantic_sample.py --private-db /private/expansion.sqlite --run-id ab4badd0aa3f --out /private/sample.json
```

Before scaling, use independent bilingual human review with inter-annotator agreement and an untouched validation set. Keep source-specific sample summaries separate from representative rates. Do not send review text to an external provider without an appropriate data-processing basis.

### Historical monitoring and release workflow

```bash
python scripts/build_v3.py
python -m quality_intel.history --out /tmp/history.json
python -m unittest discover -s tests -v
node scripts/validate.mjs
```

The public history contains two actual dates and 24 matched iOS series; Android has one released date. The daily candidate job retries an incomplete Apple cell once, records both attempts, selects one coherent page sequence, and never splices pages from different attempts. Previous successful candidate archives are retrieved and extended by app, platform, country and day; same-day observations are deduplicated. Candidate artifacts are retained for 90 days. The job still never promotes public data automatically. If a prior archive is no longer available, the job falls back explicitly to the release seed. The alert policy needs 8 distinct dates, six recent baseline observations and at least 100 cumulative ratings per reading; flags are descriptive, not a significance test. Candidate history must be reviewed before public release.

### Product lab

Official listing capabilities were checked for the three target products and nine peers. This is a desk audit, not a device walkthrough. The test lab records 16 scenario outcomes per vertical, with the same task-equivalent input, environment metadata, observed outcome and notes; results are stored only in the reviewer's browser and can be exported as JSON. No device performance, paywall conversion or user experience results are fabricated. Some tasks differ by app architecture (Retake personalized inputs, Remini restoration, Swipewipe manual sorting). Use consented imagery and disposable test media, not personal originals.
