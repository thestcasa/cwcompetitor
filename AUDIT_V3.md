# Final V3 audit | 19 December 2026

## Baseline and delta

Re-audited the released V2 commit `863982eaca45a216a13e5931f02509a25cab9afe` and the preceding [audit](AUDIT.md), not the earlier uncommitted workspace. V2 baseline passed 23 Python tests and 124 route-render checks. The release retained a well-bounded historical pilot, equal-weight peers, common-window sensitivity, 72 iOS + 66 Android listing snapshots, source links and explicit sample withholding. Those remain unchanged. The six remaining priorities identified in the product review were addressed as follows.

| Priority | V2 limitation | V3 evidence / implementation | Remaining gap |
|---|---|---|---|
| 1. Ingestion reliability | Fresh Apple coverage unreliable; Android listings only | Coherent whole-cell retry, attempt log, 6-cell live probe; public Play card dedup; authorized export ingestion with idempotent and geo-safe validation | Probe recovered 0/6 contiguous first pages; no credentials or licensed written-review export |
| 2. Contextual classification | Keywords, prior billing-only audit | 62 iOS + 22 Android negative card annotations, multi-label taxonomy and journey; strict private batch and response schemas; source-separated audit | One AI-assisted annotator; no independent gold set, no continuous semantic model |
| 3. Opportunities | Analysis and experiments disconnected from portfolio decision | Three ranked investigations with evidence, uncertainty, proposed owners, validation metrics and guardrails; links to source filters | Prioritization reflects evidence strength, not internal impact or causal proof |
| 4. History | Review-posting timeline not ingestion history | Two actual dated listing snapshots, 24 matched series, latest-reading dedup, guarded MAD-based watch logic, previous candidate history retrieval | Daily runtime and real alerts not yet proven; no trend until minimum history |
| 5. Device evaluation | Static test protocols | Official listing claims checked for all 12 apps; task-equivalent lab, 48 scenario slots, per-product context, local recording/export | 0 physical device tests performed; no outcome claims |
| 6. Frontend | Exploration-heavy, weak prioritization | New portfolio shortcut, separate research views, product/source/market filtering, consistent cards/tables, responsive layouts and persistent test worksheet | Interview demo should use focused route; still a static research product rather than multi-user enterprise platform |

## Actual live collection observations

Apple public feed: targeted Learna, Retake and Cleanup in DE and IT, four pages each, two coherent attempts per cell. First and second attempts yielded zero contiguous first pages for all six cells. Two DE cells had one later nonempty page; neither attempt is sufficient to support comparisons. This is unresolved source availability, not evidence of no reviews. Original V2 expansion remains quarantined (248/288 empty pages, zero eligible product-country comparisons).

Google Play: fresh listing fetch succeeded for all 66 mapped app-market cells; six Clever Cleaner cells remain unmapped. 198 featured card appearances collapsed to 36 unique IDs across listings. 22 unique negative cards provide qualitative context only. Cards were requested with English interface; repeated listings cannot establish user geography. Raw review IDs, authors and text are excluded from new public data.

## Contextual review quality audit

Frozen keyword baseline versus single AI-assisted contextual reference (not a human gold standard):

| Source | Unique negative reviews | Micro precision | Micro recall | Micro F1 |
|---|---:|---:|---:|---:|
| Apple expansion | 62 | 66.0% | 50.8% | 57.4% |
| Android selected cards | 22 | 74.1% | 69.0% | 71.4% |

These compare seven shared categories, not the added journey/expectations labels. No per-population rates, confidence intervals, or claim of improved model accuracy. Sparse supports and multilingual ambiguity make a human review gate necessary before adoption. Full sanitized records and metrics: `data/semantic_audit.json`. The current assessment makes the limitations of keywords visible rather than tuning on the evaluation set.

## Prioritized decisions

1. Retake: Android relative listing deficit is worse than iOS across all six markets; validate platform-specific output acceptance, failures and economics before assigning causes.
2. Cleanup: UK pilot is directional (+31.2 pp versus selected peers), with only 10 target reviews in the narrower common-date check. Billing clarity experiment is a hypothesis; use internal refund and trial denominator.
3. Learna: the pilot has 16/231 negative reviews and sparse peers; test conversational evaluation as exploratory, not a proven competitive disadvantage.

## Engineering verification

29 Python tests: all existing tests plus whole-cell retry (no splicing), perfect coverage does not retry, public card dedup/hashing, real-history dedup and minimum-date alert gates, strict semantic import and private data suppression, authorized import idempotence/stale updates/geography/permission. 130 rendered-route checks: 40 historical, 84 explorer, 6 V3 pages; additional device persistence and filter interactions. Public artifacts regenerate from sanitized inputs. Scheduled workflow updated with read-only previous-archive retrieval; candidate quarantine/review-before-release maintained. No automatic production promotion, vendor purchase or device purchase.

## Open production gates

Obtain approved developer/market-data provider access, verify export completeness and review-market semantics; independently double-annotate multilingual sample; run matched real-device scenarios; obtain a week-plus longitudinal history; verify candidate workflow across multiple scheduled executions. The dashboard is interview-ready as a transparent research prototype, not a continuously validated production quality monitoring system.
