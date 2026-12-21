# Cross-App Quality Intelligence

An independent interview project that compares Learna, Retake and Cleanup with selected competitors using public app-store data.

Live site: [cwcompetitor.onrender.com](https://cwcompetitor.onrender.com/)

This is not an official Codeway product and does not use internal company data.

## What the dashboard contains

The portfolio view brings the main information together:

- product opportunities for Learna, Retake and Cleanup;
- App Store and Google Play listing ratings across six requested markets;
- comparisons against a consistent peer set where the data is complete;
- an archived App Store written-review comparison for the US and UK;
- product pages with competitor, review and experiment views;
- CSV export for the selected market and platform scope.

Opportunity cards are proposals for further investigation. They combine an observed public signal with a hypothesis, a validation step, a metric and guardrails. They are not diagnoses or internal product decisions.

The Research notes page explains the sources, coverage rules and main limitations in one place.

## Data included

| Source | Coverage | Use |
| --- | --- | --- |
| App Store listings | 12 products, 6 markets | Rating and rating-count comparisons |
| Google Play listings | 11 verified product mappings, 6 requested markets | Rating, rating count and download-band context |
| App Store written reviews | Archived US and UK sample | Matched-window negative-review comparisons |
| Public company and partner pages | Selected product and platform articles | Product context and cited external claims |

The deployed listing snapshot contains 138 verified cells out of 144 requested combinations. Six Android cells are left unmapped because the product identity could not be verified.

The wider written-review collection did not meet the coverage requirements, so it is not used for fresh benchmark results. Missing values are shown as unavailable or withheld rather than inferred.

## Important limitations

- Store ratings are historical aggregates, not controlled samples.
- Written reviews are self-selected and do not estimate retention, revenue or overall satisfaction.
- A requested Google Play market does not establish where a reviewer lives.
- Products may have different user mixes, versions, pricing and acquisition channels.
- Review themes are descriptive labels, not confirmed root causes.
- Public data cannot establish the effect of a product change. The proposed validations would require internal events or controlled tests.

## Run locally

The site has no runtime dependencies. Python 3.11 or later is required for the data checks, and Node.js is used for static validation.

```bash
python scripts/restore_snapshot.py
python -m unittest discover -s tests -v
node scripts/validate.mjs
python -m http.server 8000 --directory dist
```

Open [http://localhost:8000](http://localhost:8000).

## Repository structure

- `dist/`: the deployed HTML, CSS, JavaScript and reviewed JSON snapshots.
- `quality_intel/`: collection and analysis code.
- `data/`: compressed or derived public data used to reproduce the published results.
- `scripts/`: snapshot preparation, validation and coverage checks.
- `tests/`: metric, data-integrity and route tests.

Raw review databases, credentials and full review text are not published.

## Updating the data

New collection runs create candidates. They do not automatically replace the published snapshot. Coverage and mappings must be reviewed before promotion.

The main reproducible checks are:

```bash
python -m quality_intel.analyze --run-id dbcd75768024
python -m quality_intel.expansion \
  --archive data/expansion_snapshot.json.gz \
  --out dist/expansion.json
node scripts/validate.mjs
```

The repository also contains adapters for authorized review exports. They require a valid source permission or provider licence and keep raw text outside the public repository.

## Deployment

The site is deployed as a Render Static Site from `main`.

- Build command: `node --check dist/app.js && node scripts/validate.mjs`
- Publish directory: `dist`
- Environment variables: none

Hash-based routes allow direct links to portfolio scopes, product views and opportunity details without server rewrites.

## Main sources

- [Apple Search API](https://performance-partners.apple.com/search-api)
- [Apple customer-review RSS feed](https://itunes.apple.com/us/rss/customerreviews/page=1/id=6478287397/sortby=mostrecent/json)
- [Codeway: Six companies, one HQ](https://www.codeway.co/blog/six-companies-one-hq)
- [Codeway: The platform underneath](https://www.codeway.co/blog/six-weeks-to-a-launch-the-platform-underneath)
- [Codeway Product Meetup](https://www.codeway.co/productmeetup)
- [Codeway: Cleanup attribution](https://www.codeway.co/blog/what-unified-attribution-changed-about-scaling-cleanup)
- [ElevenLabs: Codeway case study](https://elevenlabs.io/blog/codeway)

Product names, store listings and icons belong to their respective owners.
