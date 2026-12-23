# Documentation

| Document | What |
| --- | --- |
| [`../CHANGELOG.md`](../CHANGELOG.md) | What changed, per change |
| [`adr/`](adr/README.md) | Why big decisions were made |
| [`specs/gallery.md`](specs/gallery.md) | The gallery: pages, data model, content rules, tests |
| [`specs/link-previews.md`](specs/link-previews.md) | Title, description, preview image and sitemap for every page, written at build time |
| [`specs/2026-05-non-fraud-view.md`](specs/2026-05-non-fraud-view.md) | May 2026 dashboard: the switch that excludes fraud-flagged users |
| [`specs/2026-05-filters.md`](specs/2026-05-filters.md) | May 2026 dashboard: filters that change the numbers, from aggregate cubes |
| [`specs/2026-05-opportunities.md`](specs/2026-05-opportunities.md) | May 2026 dashboard: the Opportunities tab, levers sized with adjustable assumptions |
| [`specs/card-images.md`](specs/card-images.md) | One readable chart on each gallery card instead of the whole dashboard, and the script that draws it |
| [`specs/2026-04-maritime-terminals.md`](specs/2026-04-maritime-terminals.md) | March–April 2026: maritime terminals, telling a bottleneck from chance; the analysis, dashboard and gallery entry |
| [`specs/2025-12-animal-shelter.md`](specs/2025-12-animal-shelter.md) | December 2025: Long Beach animal shelter, the first entry on real data; the analysis, dashboard and gallery entry |
| [`specs/2025-10-consumer-complaints.md`](specs/2025-10-consumer-complaints.md) | October 2025: consumer complaints about one US bank, on real data; which columns are invented, the analysis, dashboard and gallery entry |
| [`specs/2025-09-credit-risk.md`](specs/2025-09-credit-risk.md) | September 2025: credit risk at Nova Bank; what the data allows, the rule tester, the analysis, dashboard and gallery entry |
| [`specs/2026-10-sunrise-coffee.md`](specs/2026-10-sunrise-coffee.md) | October 2026: Sunrise Coffee Chain store performance, the analysis, dashboard and gallery entry |
| [`specs/2026-11-health-systems.md`](specs/2026-11-health-systems.md) | November 2026: health system performance, the analysis, dashboard and gallery entry |
| [`specs/2026-12-wealdmere.md`](specs/2026-12-wealdmere.md) | December 2026: Wealdmere Group people analytics, the analysis, dashboard and gallery entry |
| [`specs/2026-05-upgrade-lever.md`](specs/2026-05-upgrade-lever.md) | May 2026: the Opportunities upgrade lever on monthly upgrade rates by Free stretch |
| [`specs/2026-05-free-upgrades.md`](specs/2026-05-free-upgrades.md) | May 2026: Free users upgrade more after a month of heavy listening; the Segments card that shows it |
| [`specs/2026-05-cancellation-cost.md`](specs/2026-05-cancellation-cost.md) | May 2026: paid cancellations, how many come back, and the corrected retention lever |
| [`specs/2026-05-early-listeners.md`](specs/2026-05-early-listeners.md) | May 2026: heavy early listeners have more churn events but keep paying; the Segments card that shows it |
| [`specs/2026-05-december-upgrades.md`](specs/2026-05-december-upgrades.md) | May 2026: the December upgrade peaks, a last-day reconciliation batch, and the card that shows it |
| [`specs/2026-05-loading-and-smoke-tests.md`](specs/2026-05-loading-and-smoke-tests.md) | May 2026 dashboard: data as its own file, and Playwright smoke tests of the built site |
| [`specs/2026-12-decision-first-linked-colours.md`](specs/2026-12-decision-first-linked-colours.md) | May, November and December: the decision first, linked charts, one meaning per colour (October has it in its own spec) |
| [`specs/2026-12-annotations-and-last-intervals.md`](specs/2026-12-annotations-and-last-intervals.md) | Key points marked on charts, 95% intervals for May recommendation 2 and the November Countries tab, no texts that repeat titles |
| [`specs/2026-12-fold-and-filtered-titles.md`](specs/2026-12-fold-and-filtered-titles.md) | Long tabs open on their main charts with the rest under "More detail"; May finding titles say when the chart follows a filter |
| [`specs/2026-12-direct-labels.md`](specs/2026-12-direct-labels.md) | Line charts name their lines at the line ends instead of a legend; fewer colours in three charts |
| [`specs/2026-12-headlines-summary-contrast.md`](specs/2026-12-headlines-summary-contrast.md) | All three dashboards: chart titles that state the finding, a short May summary, small text at 7.4:1 contrast and 11 px or more |
| [`specs/2026-12-sparklines-panels-intervals.md`](specs/2026-12-sparklines-panels-intervals.md) | All three dashboards: KPI sparklines, two panels instead of two value axes, 95% intervals behind the recommendations |
| [`specs/2026-12-dashboard-ux.md`](specs/2026-12-dashboard-ux.md) | All three dashboards: KPI colour as a judgement, a sticky one-row tab bar on phones, short summaries |
| [`specs/2026-05-chart-tables.md`](specs/2026-05-chart-tables.md) | May 2026 dashboard: a "Table" switch on every chart, for screen readers and copying numbers |
| [`roadmap.md`](roadmap.md) | Plan and status |

The decision to give these challenges their own repo was made in the portfolio repo: vvizh ADR 0013, `docs/adr/0013-challenge-data-di-repo-dan-subdomain-sendiri.md` (in Indonesian).

## Workflow

1. Medium or larger features: write a spec in `specs/` first.
2. Decisions that are hard to undo: a new ADR in `adr/`.
3. Every commit updates `CHANGELOG.md`.
4. Before committing: `npm test` and `npm run build`.
