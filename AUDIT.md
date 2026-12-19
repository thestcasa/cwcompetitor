# Cross-App Quality Intelligence — release audit, 19 Dec 2026

## Scope and baseline

Re-audit of deployed `d995a97` against the pre-improvement audit at 00:08 UTC on 19 Dec (7.5/10 interview prototype, 6/10 standalone). Recovered the previous review from conversation history and independently cloned the repository. The public live `/analysis.json` SHA-256 matched the baseline repository file (`248c605882ca5dc03b71590bd1c3d76b0221007bd841c3cd33305fc524c9c3f5`). Baseline 14 Python tests and 40 route-render checks passed. The findings below distinguish verified behavior from limitations.

| Earlier issue | Re-audit | Release action |
|---|---|---|
| Different US/UK windows and sparse peers | Previous fix present: same-date sensitivity, explicit n and withheld benchmarks. Still not population inference. | Preserve matched-window pilot and separate fresh expansion. |
| Peer-selection bias | Leave-one-out and joint gap bounds present. | Preserve; no new Android peer-quality score without a valid sample. |
| Billing theme false negatives | Previous AI-assisted 34-review holdout: precision 92.3%, recall 70.6%; no human gold set. | Extend exploratory keyword coverage in French/German/Spanish/Italian, fixture tests only. Do not equate this with validated language classification. |
| Pipeline visibility and refresh | Previous runner exists, but HTTP success alone can pass an invalid candidate. | Contiguous-page gate, quarantined expansion, versioned sanitized candidate runner and scheduled GitHub Actions definition. No automatic promotion. |
| Frontend portfolio charts, severity color, repo link | Present in implementation and pilot routes; base data live parity confirmed. | New market/platform explorer, filterable detail, source links, CSV, explicit health panel, safe hash handling. |
| Unperformed hands-on tests | Protocols only. | Remain proposals; do not imply app testing was performed. |

## New verified issue: misleading transport-health signal

Dec 18 pilot: Remini US page 3 was empty while page 4 returned 50 records. The old algorithm extended the lookback via page 4. Corrected analysis uses the contiguous prefix (pages 1–2), discarding subsequent pages. The earliest prefix date is Nov 9, before the matched window Nov 18–Dec 17, so all matched counts and peer gaps remain unchanged. The full fetched/usable coverage may differ; 4,479 remains the run's distinct app/storefront/review-observation count. Existing sparse comparisons remain gated. Baseline 1–2-star rate is not customer satisfaction or a population estimate.

Fresh Dec 19 run `ab4badd0aa3f`: all 288 Apple requests returned HTTP-level success, but 248 were empty; 24 app-market cells contained a nonempty page after an earlier empty page, and 38 cells returned zero records across all requested pages. No product-market review benchmark meets the expanded strict completeness/minimum-n policy. 1,931 distinct observations were captured and archived in sanitized form, **not promoted into new quality rankings**. A repeat probe of a missing Learna UK page still returned no entries. This establishes source incompleteness, not an absence of user reviews. The Dec 18 pilot therefore remains the evidence baseline.

## Expansion: verified data and semantics

* Six requested markets: US, UK, Germany, France, Spain, Italy. Four European countries added, not an EU-wide estimate.
* 72 Apple listing snapshots; 66 Google Play public listing snapshots from 11 verified package mappings. Clever Cleaner Android counterpart unverified, six cells explicitly unmapped. 138 listing snapshots of 144 configured cells.
* Google Play `SoftwareApplication` structured listing metadata validates package identity; public listing ratings and rating counts are separate from written-review samples. Requests used `hl=en`, `gl=<country>`: market is a request parameter, not verified account/residency. Counts/download bands may be global or repeated; never sum across markets. 198 public selected review-card appearances are not distinct or longitudinal samples; no text or IDs persisted and no Android negative-share calculation. Google's official developer review API requires authorization to the app (https://developers.google.com/android-publisher/reply-to-reviews); reliable competitor feed not available via that API. No hidden or authenticated endpoint used.
* Retake observed listing ratings (iOS / Play): US 4.61/3.68; UK 4.45/3.17; DE 4.51/3.38; FR 4.43/3.65; ES 4.55/3.31; IT 4.54/3.24. Across the same three Retake peers, the Android rating deficit is worse than the iOS deficit in all six requested markets (UK: −1.06 stars Android versus −0.11 iOS). The equal-weight peer mean uses the identical peer identities within each market; Cleanup uses two common peers and excludes the unmapped Clever Cleaner from every platform. A useful cross-store signal, not a causal estimate. Ask whether generation acceptance, compatibility, paywall exposure or acquisition/reviewer mix explains the pattern; validate using internal data.
* Derived archive `data/expansion_snapshot.json.gz` contains source lineage, hashed identifiers, rating/date/version/page/flags; no review text, original review IDs or reviewer identities. Rebuild exact `dist/expansion.json` with `python -m quality_intel.expansion --archive data/expansion_snapshot.json.gz --out dist/expansion.json`.

## Operational boundary

The new explorer does not merge fresh/archived observations or combine differently defined platform metrics. All candidate artifacts are separate from production data. The scheduled job definition archives only derived artifacts for 30 days, without public raw review storage or automatic promotion. On a persistent private machine the runner can reuse its canonical SQLite DB and upsert; Actions runners are ephemeral, so the archived hashed observations (per run) are the history, not a continuously running database. A schedule definition is not proof of subsequent successful runs. Review collection gaps, licensed/authorized Android review ingestion, independent multilingual validation, hands-on protocols and longitudinal evidence remain open. Google Play markup can change; parsing fails closed when structure/package is invalid.

## Verification

23 Python unit/integration tests; 40 original route-render checks and 84 expansion route-render checks (7 market choices × 3 platform choices × 4 product choices). Recomputed pilot and expansion from public archives and compared to checked-in output. No automatic new quality claims. Actual mobile-device testing and real-world data-provider reliability remain distinct from deterministic tests.
