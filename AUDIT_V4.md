# Unified market analysis | 20 December 2026

## Release scope

The same portfolio/product routes now serve all six requested markets and both platforms. A single URL-backed market selection (including custom sets) and platform selection governs the listing, historical review, history, and qualitative annotation views. Old /markets links remain aliases. Product experiments and device tests are proposals, not observations. Device-test context is separately user-entered.

The 138 verified listing snapshots, 4,479 archived observations and eligible historical benchmarks are unchanged. Listing gaps are historical target-minus-peer ratings, computed per storefront and platform using identical verified cross-store peers. For selected-market summaries each market gets equal weight; if any selected market lacks a valid gap or uses a different peer set, the aggregate is withheld. Rating counts and rating levels are not pooled across markets or stores. This is not a population-weighted quality measure.

The Dec 18 archived App Store review pilot is integrated into the same scope, but explicitly labeled with its actual country subset and date. No six-market or Android written-review rate is asserted; missing country/platform cells are withheld, not zero. Approved US+UK aggregate uses existing target-market standardization. Historical data is not relabeled as fresh. Android qualitative annotations have unknown reviewer geography and appear only when all markets are selected, with provenance explicit. CSV records carry metric type, source, date, scope, status and separate units.

## Additional acquisition audit

A targeted reproducible probe of the public Apple customer-review feed on Dec 20 checked page 1 for 72 app-country cells (three products, three peers each, six countries). With a maximum of two pages, deeper pages are fetched only if all four peer-group first pages return observations. The result: 15/72 cells had any first-page review observations, 710 unique within-cell review observations total (not deduplicated across countries; not a new benchmark), 0/18 product-market groups qualified even for deeper collection. The probe did not publish review text or IDs. See `data/coverage_probe_2026-12-20.json`; rerun with:

```bash
python scripts/probe_review_coverage.py --markets us gb de fr es it --products Learna Retake Cleanup --max-pages 2 --out /tmp/coverage.json
```

The previous Dec 19 run had 248/288 empty pages and 24 pagination holes. Simply increasing requested pages cannot repair a missing first page. Existing archive sensitivity at 30, 60 and 90 days left all nine eligibility decisions unchanged. In the 30-day pilot, minimum per-app matched counts for Learna US/UK/combined are 1/3/4; Retake UK minimum is 4. In the 90-day analysis those counts rose only to 1/7/8 and 16, respectively. Threshold stays 20, and changing the period post hoc is not an evidence upgrade.

Next acquisition path: build contiguous historical coverage by repeated authorized collection, preserve all five rating levels, ensure same calendar windows and app/territory provenance, deduplicate identity and edits, then explicitly review each candidate group before release. Developer-authorized Apple App Store Connect can filter owned-app reviews by territory; Google Play Developer API is authenticated and recent-only. For competitors use a licensed provider such as AppTweak (tracked apps, country/device/date filters); check actual backfill availability, licensing and geography. Android language is not country. Existing private authorized CSV import supports approved exports without claiming completeness. No additional subscription, credential, or provider data was available/used. Public store-card scraping is not a replacement for a representative review feed.

Sources:
- https://developer.apple.com/documentation/appstoreconnectapi/customer-reviews/
- https://developers.google.com/android-publisher/reply-to-reviews
- https://developers.apptweak.com/reference/app-reviews

## Verification

- 31 Python tests including targeted probe stop and dedup behavior.
- 2,457 combinations (63 nonempty market sets × 3 platform scopes × 13 portfolio/product routes), including scope-aligned export assertions and evidence withholding.
- 84 legacy explorer bookmarks checked, plus 72 scoped research views, methodology and device-test persistence.
- Equal-market aggregate formula and missing-cell withholding checked. No baseline research dataset changed.
- Live desktop check: verified scope persistence between portfolio, product and review views, custom US + Germany selection, Android withheld review status and visible scoped archive. Rapid consecutive filter events now route synchronously; latest probe diagnostics are visible in the selected scope. The local headless Chromium binary was unavailable, so mobile visual verification was not performed.
