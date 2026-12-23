# Roadmap

| Item | Status | Notes |
| --- | --- | --- |
| Repo, gallery and entry pages, content rules and CI | Done (2026-12-19) | [Spec](specs/gallery.md) |
| Decision first, linked charts, one meaning per colour | Done (2026-12-23) | All four dashboards; October first, then May, November and December ([spec](specs/2026-12-decision-first-linked-colours.md), [ADR 0010](adr/0010-one-meaning-per-chart-colour.md)) |
| Gallery card images | Done (2026-12-23) | Each card shows one readable chart instead of the whole dashboard ([spec](specs/card-images.md)) |
| December 2025 (animal shelter) | Done (2026-12-23) | Practice (deadline passed); real records of Long Beach, 2017 to 2025; dashboard live at `/2025-12-animal-shelter/dashboard/` ([spec](specs/2025-12-animal-shelter.md), [ADR 0011](adr/0011-real-data-is-labelled.md)) |
| October 2025 (consumer complaints) | Done (2026-12-23) | Practice (deadline passed); real complaints about one US bank, 2017 to 2023; the file's company and response-time columns are random and not used; dashboard live at `/2025-10-consumer-complaints/dashboard/` ([spec](specs/2025-10-consumer-complaints.md)) |
| September 2025 (Nova Bank credit risk) | Done (2026-12-24) | Practice (deadline passed); synthetic loans in which six profiles always default, extra columns random; rule tester; dashboard live at `/2025-09-credit-risk/dashboard/` ([spec](specs/2025-09-credit-risk.md)) |
| September 2026 (Golden Wok) | Dropped (2026-12-23) | The columns are random numbers and none of the brief's patterns is in them ([why](specs/2025-12-animal-shelter.md#what-the-data-allows)) |
| March–April 2026 (maritime terminals) | Done (2026-12-23) | Practice (deadline passed); the data shows no bottleneck and no Suez effect, so the entry tells a bottleneck from chance; dashboard live at `/2026-04-maritime-terminals/dashboard/` ([spec](specs/2026-04-maritime-terminals.md)) |
| October 2026 (Sunrise Coffee Chain) | Done (2026-12-22) | Practice (deadline passed); findings, dashboard live at `/2026-10-sunrise-coffee/dashboard/` ([spec](specs/2026-10-sunrise-coffee.md)); later the same day: a tab for one store, a range in the new-site calculator, and what the 80% means; 2026-12-23: the decision first, linked charts, one meaning per colour ([ADR 0010](adr/0010-one-meaning-per-chart-colour.md)) |
| November 2026 (health system performance) | Done (2026-12-21) | Practice (deadline 24 Nov passed); findings, dashboard live at `/2026-11-health-systems/dashboard/` ([spec](specs/2026-11-health-systems.md)); later the same day: excess deaths, health system model, diabetes age-adjusted, a Countries tab and a shorter summary, recovery drivers and a weighting check |
| First entries: December 2026 (Wealdmere Group), May 2026 (music streaming) | Started | May 2026 done (2026-12-19): practice entry with its React dashboard (ADR 0003), live at `/2026-05-music-streaming/dashboard/` (ADR 0004). December done (2026-12-21): not submitted (work started after the 15 Dec deadline), so `practice`; findings, dashboard live at `/2026-12-wealdmere/dashboard/` ([spec](specs/2026-12-wealdmere.md)) |
| May 2026 upgrade lever rebuilt | Done (2026-12-20) | [Spec](specs/2026-05-upgrade-lever.md); light Free listeners at the heavy monthly rate: about 42 more paying users after a year, $526 |
| May 2026 Free listeners who upgrade | Done (2026-12-20) | [Spec](specs/2026-05-free-upgrades.md); recent listening, not listening style or user traits; upgrade lever rebuilt the same day |
| May 2026 cancellation cost | Done (2026-12-20) | [Spec](specs/2026-05-cancellation-cost.md); 50 of 63 paid cancellations in 2024 came back; $12.91 of MRR a month lasting; retention lever about $39, not $180 |
| May 2026 early listeners and churn | Done (2026-12-20) | [Spec](specs/2026-05-early-listeners.md); churn events are mostly not exits; "Churn by early engagement" shows paid cancellations and paying now |
| May 2026 December upgrade peaks | Done (2026-12-20) | [Spec](specs/2026-05-december-upgrades.md); a last-day reconciliation batch, not campaigns or renewals; Revenue tab card "Upgrades by month, by trigger" |
| May 2026 data loaded separately, smoke tests | Done (2026-12-20) | [Spec](specs/2026-05-loading-and-smoke-tests.md), [ADR 0006](adr/0006-dashboard-data-loaded-at-runtime.md), [ADR 0007](adr/0007-smoke-tests-with-playwright.md); code 2.4 MB → 0.92 MB, 29 Playwright checks on CI |
| May 2026 charts as tables | Done (2026-12-19) | [Spec](specs/2026-05-chart-tables.md); "Table" switch on all 29 chart cards, built from each chart's own option |
| May 2026 royalty leakage by artist | Done (2026-12-19) | [Spec](specs/2026-05-non-fraud-view.md); Fraud tab card beside the track card |
| May 2026 opportunity sizing | Done (2026-12-19) | [Spec](specs/2026-05-opportunities.md); Opportunities tab with four levers and sliders |
| May 2026 dashboard filters that change the numbers | Done (2026-12-19) | [Spec](specs/2026-05-filters.md), [ADR 0005](adr/0005-filters-select-users-and-read-cubes.md); 27 of 38 cards and tiles follow country and tier, those with months also the date range; filters in the URL, headline label, small-group warning, KPI comparison; later also free-to-paid conversion, early-engagement churn, pre-churn listening, tier migration and the upgrade lever (user-history cubes) |
| May 2026 dashboard without fraud-flagged users | Done (2026-12-19) | [Spec](specs/2026-05-non-fraud-view.md); "Fraud-flagged users: Include / Exclude" switch, `?users=genuine`; royalty leakage card on the Fraud tab |
| `datadna.vvizh.com` live | Done (2026-12-19) | Deployed with `wrangler deploy`; the custom domain is in `wrangler.jsonc` |
| Connect Workers Builds (deploy on push to `main`) | Done (2026-12-19) | Build `npm run build`, deploy `npx wrangler deploy`, preview builds for other branches |
| Link from vvizh.com Series | Done (2026-12-19) | Card with the May 2026 image links to datadna.vvizh.com |
| Annotations, last intervals, fewer repeats | Done (2026-12-22) | [Spec](specs/2026-12-annotations-and-last-intervals.md); all three dashboards |
| Folded detail, May titles under filters | Done (2026-12-21) | [Spec](specs/2026-12-fold-and-filtered-titles.md); six long tabs, 22 May titles |
| Direct labels and fewer colours | Done (2026-12-21) | [Spec](specs/2026-12-direct-labels.md); November and December (May has no multi-line chart) |
| Headline titles, short May summary, small text contrast | Done (2026-12-21) | [Spec](specs/2026-12-headlines-summary-contrast.md); all three dashboards |
| KPI sparklines, two panels, 95% intervals | Done (2026-12-21) | [Spec](specs/2026-12-sparklines-panels-intervals.md), [ADR 0009](adr/0009-intervals-and-no-dual-axes.md); all three dashboards |
| Dashboard UX: KPI colour, phone tabs, short summaries | Done (2026-12-21) | [Spec](specs/2026-12-dashboard-ux.md), [ADR 0008](adr/0008-kpi-colour-means-a-judgement.md); all three dashboards |
| Per-page `<title>`, Open Graph image and sitemap | Done (2026-12-22) | [Spec](specs/link-previews.md); written into the HTML at build time |
