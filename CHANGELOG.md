# Changelog

All notable changes to datadna-challenges. Newest first.

| Date | PR / Commit | Change | Spec / ADR |
| --- | --- | --- | --- |
| 2026-12-29 | Correction to ADR 0012 | A page is downloaded in full on every visit, not only after the site has changed; nothing on the site changes | [ADR 0012](docs/adr/0012-each-page-is-one-file.md) |
| 2026-12-29 | Pages no longer stay blank during a deploy | For about a minute after a deploy a page could ask for code from the other version and stay blank. The build now puts each page's code and styles inside the page; content and looks are unchanged | [ADR 0012](docs/adr/0012-each-page-is-one-file.md) |
| 2026-12-24 | September 2025 analysis, dashboard and entry | Credit risk at Nova Bank (practice, synthetic data): refusing six narrow loan profiles avoids 66.2% of defaults without refusing one good borrower, where two usual cut-offs avoid 70.6% and refuse 2,909. Six tabs with a rule tester, live at `/2025-09-credit-risk/dashboard/`, the eighth gallery entry | [Spec](docs/specs/2025-09-credit-risk.md) |
| 2026-12-23 | October 2025: advice for the regulator, clearer charts | The recommendations now address the regulator, as the brief asks, and no longer suggest stricter checks for applicants from some states; the late-answers chart marks the first alarm and the peak; the growth chart draws the growth itself | [Spec](docs/specs/2025-10-consumer-complaints.md) |
| 2026-12-23 | October 2025 analysis, dashboard and entry | Complaints about one US bank (practice), on real data: accounts and cards opened in customers’ names went from 12 to 123 complaints a month, and late answers from 0.31% to 42.3% at the peak. The file’s 1,081 companies and response times turn out to be random and are not used; six tabs, live at `/2025-10-consumer-complaints/dashboard/`, the seventh gallery entry | [Spec](docs/specs/2025-10-consumer-complaints.md) |
| 2026-12-23 | Charts drawn again when the font comes late | On a slow connection chart labels could lose their first letters (November on phones, 1 to 3 px). All six dashboards now draw their charts again when the font arrives after the 1.5-second wait | — |
| 2026-12-23 | December 2025 analysis, dashboard and entry | Long Beach animal shelter (practice), the first entry on real data: young kittens leaving alive rose from 62.7% to 84.3%, late-season newborns are the gap; like-for-like rates show how much of a change comes from the animals that arrive; five tabs, live at `/2025-12-animal-shelter/dashboard/`. Entries now say whether their data is real or synthetic | [Spec](docs/specs/2025-12-animal-shelter.md), [ADR 0011](docs/adr/0011-real-data-is-labelled.md) |
| 2026-12-23 | Link previews show the card's chart | A shared link shows the same readable chart as the gallery card instead of a corner of the dashboard | [Spec](docs/specs/link-previews.md) |
| 2026-12-23 | Gallery cards show one readable chart | Each card shows a single chart in a different form instead of a shrunken dashboard; `npm run cards` draws them from the built dashboards | [Spec](docs/specs/card-images.md) |
| 2026-12-23 | Tooltips stay on the screen, April labels | On phones a chart's tooltip ran up to 129 px off the screen in four dashboards; it now stays inside its chart. Header links are twice as tall to tap; April's cut and colliding labels and two unclear sentences are fixed | — |
| 2026-12-23 | March–April 2026 analysis, dashboard and entry | Maritime terminals (practice): the durations are chance, so the dashboard shows why no terminal is a proven bottleneck; five tabs, with a "find the real ranking" test against shuffled data; live at `/2026-04-maritime-terminals/dashboard/`, the fifth gallery entry | [Spec](docs/specs/2026-04-maritime-terminals.md) |
| 2026-12-23 | May, November and December: decision first, linked charts, one meaning per colour | The October change applied to the other three: the first tab opens with the first recommendation and a number for each next one; countries (November), stores (December) and artists (May) are marked in the other charts, and a country opens its page; blue is the subject, grey the comparison | [Spec](docs/specs/2026-12-decision-first-linked-colours.md), [ADR 0010](docs/adr/0010-one-meaning-per-chart-colour.md) |
| 2026-12-23 | October 2026: decision first, linked charts, one meaning per colour | The Summary opens with the decision and three actions with their value a year; pointing at a store marks it in the other charts and selecting it opens its page; blue is the subject, grey the comparison, red and green a judgement | [Spec](docs/specs/2026-10-sunrise-coffee.md#2026-12-23-the-decision-first-linked-charts-one-meaning-per-colour), [ADR 0010](docs/adr/0010-one-meaning-per-chart-colour.md) |
| 2026-12-22 | October 2026: one store, a range, what 80% means | A "One store" tab with a picker shows what sales, rent and staffing add to a store's profit; the new-site calculator gives a 95% range and the months with a loss; the 80% is explained as partly arithmetic, with the exact split (staffing 63.5%, rent 22.7%, sales 13.9%) | [Spec](docs/specs/2026-10-sunrise-coffee.md#later-on-2026-12-22-one-store-a-range-and-what-80-means) |
| 2026-12-22 | Chart labels no longer cut off | All dashboards wait up to 1.5 seconds for their font before drawing; on phones, horizontal charts set the room for names from the longest one (up to 19 px was missing in December) | — |
| 2026-12-22 | October 2026 analysis, dashboard and entry | Sunrise Coffee Chain (practice): four analysis scripts, findings, a seven-tab dashboard live at `/2026-10-sunrise-coffee/dashboard/` and a fourth gallery entry; stores sell the same, rent and staffing explain 80% of the differences in profit; a calculator for new sites | [Spec](docs/specs/2026-10-sunrise-coffee.md) |
| 2026-12-22 | Link previews, titles and sitemap per page | Every entry page and dashboard has its own title, description, canonical URL and 1200×630 preview image in the HTML as served; `sitemap.xml` lists all pages | [Spec](docs/specs/link-previews.md) |
| 2026-12-22 | Annotations, last intervals, fewer repeats | Key points marked on the charts (peaks, the year the UK passed the EU, the December 2024 batch); 95% intervals for May recommendation 2 (lasting loss $13 of MRR a month, 95% CI $6 to $20) and the November Countries KPIs; a country is "above" or "below" all regions only when its interval says so | [Spec](docs/specs/2026-12-annotations-and-last-intervals.md) |
| 2026-12-21 | Folded detail, May titles under filters | Six tabs with more than five charts open on the cards their findings rest on and fold the rest under "More detail"; May finding titles get a line saying they describe all users when the chart follows a filter | [Spec](docs/specs/2026-12-fold-and-filtered-titles.md) |
| 2026-12-21 | Direct labels and fewer colours | Line charts name their lines at the line ends instead of in a legend, with labels pulled apart where lines end close together; legend kept on phones and for bars. Burnout scatter in one colour; eNPS and absence lines in grey with highlights | [Spec](docs/specs/2026-12-direct-labels.md) |
| 2026-12-21 | Headline titles, short May summary, readable small text | 78 chart titles now state the finding (e.g. "Referral hires resign in their first year at less than half the job-board rate"); May's Executive shows one line per top finding and recommendation; muted text #a3a3a3 (7.4:1), no faded or 10 px text | [Spec](docs/specs/2026-12-headlines-summary-contrast.md) |
| 2026-12-21 | Sparklines, two panels, 95% intervals | KPI tiles show their trend as a sparkline; seven dual-axis charts became two stacked panels; the numbers behind recommendations carry 95% intervals (e.g. the December reset −15.9 points, 95% CI −21.2 to −10.7; November vacancies without the UK r = 0.16, −0.21 to 0.48) | [Spec](docs/specs/2026-12-sparklines-panels-intervals.md), [ADR 0009](docs/adr/0009-intervals-and-no-dual-axes.md) |
| 2026-12-21 | Dashboard UX: KPI colour, phone tabs, short summaries | KPI tiles neutral unless judged (ADR 0008); on phones the tab bar is one sticky row; December and November summaries show one line per finding and recommendation | [Spec](docs/specs/2026-12-dashboard-ux.md), [ADR 0008](docs/adr/0008-kpi-colour-means-a-judgement.md) |
| 2026-12-21 | Smoke tests: wait for dashboard data | Dashboard smoke tests wait up to 30 s for "Loading data…" to go before checking; live runs get 60 s a test. Fixes May phone tests failing now and then against the live site | [ADR 0007](docs/adr/0007-smoke-tests-with-playwright.md) |
| 2026-12-21 | November 2026: recovery drivers and a weighting check | Recommendation 1 no longer ties funding to vacancies (without the UK, r = 0.16); new cards for what explains recovery, beds and all-cause deaths, and the weighting check | [Spec](docs/specs/2026-11-health-systems.md#2026-12-21-recovery-drivers-weighting-check-slow-moving-measures) |
| 2026-12-21 | November 2026: countries and a shorter summary | Countries tab with a country picker (six KPIs and five charts against all regions, plus a table of every country); Summary shows one line per finding, the full findings fold out | [Spec](docs/specs/2026-11-health-systems.md#2026-12-21-a-view-by-country-a-shorter-summary) |
| 2026-12-21 | November 2026: excess deaths, model, diabetes | Excess deaths still 10.3 per 100,000 a quarter after the pandemic, above zero in 31 of 32 countries; health system model does not explain elective recovery (Beveridge systems 1.01× to 1.99× their 2019 wait in 2024); diabetes is age-adjusted, so its rise is not ageing | [Spec](docs/specs/2026-11-health-systems.md#2026-12-21-excess-deaths-health-system-model-diabetes-age-adjusted) |
| 2026-12-21 | November 2026 analysis, dashboard and entry | Health system performance (practice): five analysis scripts, findings, a seven-tab dashboard live at `/2026-11-health-systems/dashboard/` and a third gallery entry; elective waits 1.88× in 2021, the United Kingdom 1.35× the EU in 2024 | [Spec](docs/specs/2026-11-health-systems.md) |
| 2026-12-21 | December 2026: narrow charts | Compact chart layout below 420 px: wrapped labels, one legend line at the top, no colliding text on phones or 1280 px laptops | [Spec](docs/specs/2026-12-wealdmere.md#2026-12-21-narrow-charts-phones-and-the-three-column-grid) |
| 2026-12-21 | December 2026: performance and dismissals | Ratings barely predict resignations; Strong and Outstanding store leavers fell from about 112 to 71 a year; dismissals did not rise after the reset | [Spec](docs/specs/2026-12-wealdmere.md#2026-12-21-performance-of-leavers-and-involuntary-turnover) |
| 2026-12-21 | December 2026: evidence and method | Survey statements chart, store scatter (before against change), Method tab with headcount by month, method notes and what the data cannot show | [Spec](docs/specs/2026-12-wealdmere.md#2026-12-21-evidence-and-method-in-the-dashboard) |
| 2026-12-21 | December 2026: the reset in people | About 287 store resignations a year avoided; the reset cut store first-year turnover from 79.3% to 51.6% and 18–24 turnover from 72.3% to 39.2%; dashboard text numbers read from the data | [Spec](docs/specs/2026-12-wealdmere.md#changes) |
| 2026-12-21 | December 2026 dashboard and entry | Wealdmere Group dashboard (six tabs) live at `/2026-12-wealdmere/dashboard/`; second gallery entry, practice, newest first | [Spec](docs/specs/2026-12-wealdmere.md) |
| 2026-12-21 | December 2026 analysis | Wealdmere Group (practice): brief, five analysis scripts and the findings report; store voluntary turnover 41.8% → 24.4% after the reset, against 27.3% → 25.9% at the comparison sites | [Spec](docs/specs/2026-12-wealdmere.md) |
| 2026-12-20 | May 2026 image | Gallery image retaken from the live Executive tab with today's findings and recommendations; now 1600×1190 | — |
| 2026-12-20 | headline churn numbers | May 2026: "about half of a mature cohort cancels" becomes 5.2% of 2021 signups cancelling a paid plan for good; listening before a cancellation now uses paid cancellations: sessions 14% shorter, skips unchanged | [Spec](docs/specs/2026-05-cancellation-cost.md) |
| 2026-12-20 | upgrade lever | May 2026: the Opportunities upgrade lever uses monthly upgrade rates by Free stretch; light Free listeners at the heavy rate give about 42 more paying users after a year, $526 a month (was $300 on the old split) | [Spec](docs/specs/2026-05-upgrade-lever.md) |
| 2026-12-20 | Free upgrades | May 2026: what separates Free listeners who upgrade is how much they listened in the last 30 days (5.7% upgrade next after none, 15.1% after 16+ sessions), not how they listen; the old 74.7% / 49.6% split compared users who are Free now. New Segments card | [Spec](docs/specs/2026-05-free-upgrades.md) |
| 2026-12-20 | cancellation cost | May 2026: recommendation 2 recounted. 2024 had 63 paid cancellations ($60 of MRR a month), 50 came back; the lasting loss is $12.91 a month and the retention lever about $39 after a year, not $180 | [Spec](docs/specs/2026-05-cancellation-cost.md) |
| 2026-12-20 | early listeners | May 2026: heavy early listeners have more churn events but do not leave (90% pay now, 66 of 70 paid cancellers came back, none stopped listening); findings corrected, Segments card shows paid cancellations and paying now | [Spec](docs/specs/2026-05-early-listeners.md) |
| 2026-12-20 | December upgrades | May 2026: the December 2024 upgrade peak is a reconciliation batch on the last day of the data (76 upgrades, 34 downgrades, +$500 MRR), not a campaign or renewals; findings corrected, new Revenue card splits upgrades by trigger | [Spec](docs/specs/2026-05-december-upgrades.md) |
| 2026-12-20 | data file and smoke tests | May 2026 dashboard: the data loads as its own hashed file, so the code drops from 2.4 MB to 0.92 MB (297 KB gzipped); Playwright smoke tests of the built site on CI and against the live site; CI now also runs the dashboard's unit tests; favicon 404 fixed | [Spec](docs/specs/2026-05-loading-and-smoke-tests.md), [ADR 0006](docs/adr/0006-dashboard-data-loaded-at-runtime.md), [ADR 0007](docs/adr/0007-smoke-tests-with-playwright.md) |
| 2026-12-19 | charts as tables | May 2026 dashboard: a "Table" switch on every chart card shows the same numbers as an accessible table that follows the filters; wide tables and panels no longer widen the page on phones | [Spec](docs/specs/2026-05-chart-tables.md) |
| 2026-12-19 | user-history filters | May 2026 dashboard: free-to-paid conversion, churn by early engagement, listening before a cancellation, tier migration and the upgrade lever now follow country and tier, from four new cubes; conversion tooltip no longer hard-codes 97 sessions | [Spec](docs/specs/2026-05-filters.md) |
| 2026-12-19 | leakage by artist | May 2026 dashboard: Fraud tab card splitting each artist's revenue into flagged and other; flagged accounts bring 81.2% of the top 20 artists' revenue, and over half for 255 of 377 artists | [Spec](docs/specs/2026-05-non-fraud-view.md) |
| 2026-12-19 | entry image | May 2026 entry image retaken: it now shows the seventh tab, Opportunities; alt text mentions the filters and the new tab | [ADR 0004](docs/adr/0004-published-dashboards-in-the-gallery.md) |
| 2026-12-19 | opportunity sizing | May 2026 dashboard: new Opportunities tab sizing upgrades, retention, paid share in the weakest markets and the fraud downside, with sliders for the assumptions; findings lead on which lever is biggest | [Spec](docs/specs/2026-05-opportunities.md) |
| 2026-12-19 | filter follow-ups | May 2026 dashboard: filters kept in the URL (shareable, survive a reload), tab headlines labelled when they describe more than the selection, a warning below 50 users, "Without filters" comparison on the Executive KPIs | [Spec](docs/specs/2026-05-filters.md) |
| 2026-12-19 | filters | May 2026 dashboard: country, tier and month filters now change the numbers: 27 of 38 cards and tiles follow country and tier (13 followed any filter before), and those with months also the date range; computed from aggregate cubes by user segment | [ADR 0005](docs/adr/0005-filters-select-users-and-read-cubes.md), [Spec](docs/specs/2026-05-filters.md) |
| 2026-12-19 | dashboard polish | May 2026 dashboard: readable on phones, empty fraud rules moved out of the table, scorecard thresholds on screen, links to the gallery entry, findings and source; entry image retaken | [ADR 0004](docs/adr/0004-published-dashboards-in-the-gallery.md) |
| 2026-12-19 | royalty leakage | May 2026 dashboard: Fraud tab card showing how many plays of each top track come from fraud-flagged accounts; entry image retaken with the fraud switch | [Spec](docs/specs/2026-05-non-fraud-view.md) |
| 2026-12-19 | findings without flagged users | May 2026 findings add what holds and what changes without fraud-flagged users; early heavy listening still predicts cancelling; top-track plays are 98.8% flagged | [Spec](docs/specs/2026-05-non-fraud-view.md) |
| 2026-12-19 | non-fraud view | May 2026 dashboard: "Fraud-flagged users: Include / Exclude" switch shows every tab except Fraud for the 479 users without a fraud flag | [Spec](docs/specs/2026-05-non-fraud-view.md) |
| 2026-12-19 | dashboard copy | May 2026 findings and dashboard copy rewritten in plain language: tab headlines state findings, no overclaims, no false precision, churn cost corrected to about $60 a month; entry image retaken | [ADR 0004](docs/adr/0004-published-dashboards-in-the-gallery.md) |
| 2026-12-19 | dashboard numbers | May 2026 dashboard: conflicting numbers fixed, unreached cohort windows blank, clipped axis labels, filter notes on tables, duplicate cohort chart removed | [ADR 0004](docs/adr/0004-published-dashboards-in-the-gallery.md) |
| 2026-12-19 | live dashboard | May 2026 dashboard live at `/2026-05-music-streaming/dashboard/`, built into the gallery site from committed aggregate data; the entry page links to it | [ADR 0004](docs/adr/0004-published-dashboards-in-the-gallery.md), [Spec](docs/specs/gallery.md) |
| 2026-12-19 | Workers Builds | Workers Builds connected: every push to `main` builds and deploys, other branches get previews | [ADR 0001](docs/adr/0001-static-site-on-workers.md) |
| 2026-12-19 | go live | Live at `datadna.vvizh.com`: custom domain in `wrangler.jsonc`, first deploy with wrangler. History rewritten to drop co-author trailers | [ADR 0001](docs/adr/0001-static-site-on-workers.md) |
| 2026-12-19 | May 2026 dashboard | May 2026 dashboard rebuilt and finished in React like the gallery; first gallery entry: May 2026 as practice | [ADR 0003](docs/adr/0003-challenge-dashboards-in-react.md), [Spec](docs/specs/gallery.md) |
| 2026-12-19 | May 2026 status | May 2026 recorded as practice (not submitted before 24 May) | [Spec](docs/specs/gallery.md) |
| 2026-12-19 | May 2026 work | May 2026 music streaming work moved in: findings, Python scripts, unfinished dashboard with its spec; no datasets or script outputs | [ADR 0002](docs/adr/0002-no-datasets-in-repo.md) |
| 2026-12-19 | initial commit | Repo set up: gallery and entry pages, entry data model with content rules and tests, CI, Workers config; no entries yet | [Spec](docs/specs/gallery.md), [ADR 0001](docs/adr/0001-static-site-on-workers.md), [ADR 0002](docs/adr/0002-no-datasets-in-repo.md) |

## 2026-12-29: pages no longer stay blank during a deploy

### Added
- `scripts/inline-code.mjs`, the last step of the build: puts the JavaScript and CSS of all 17 pages inside their `index.html`. The build fails if a page would load more code later (ADR 0012).
- A smoke test that the gallery and an entry page load no separate script or stylesheet.

### Changed
- The size test now measures the May dashboard's page with its code inside. The limit is still 1.2 MB, and the data is still a separate file (ADR 0006).

## 2026-12-24: September 2025, credit risk at Nova Bank

### Added

- Analysis of 32,581 loans: five scripts and a findings report. In six loan profiles every loan defaulted (4,709 of 4,709). A model that scored loans it had not seen confirms them: refusing as many loans, it avoids 66.4% of defaults and refuses 4 good borrowers.
- A check of the file itself: twelve columns are a public dataset, the columns added for the challenge (country, gender, employment and others) are random, and groups that always default show that the outcomes are synthetic.
- Dashboard with six tabs and the eighth gallery entry (`practice`), with its image, card and link preview. The Lending rules tab has a tester: switch rules on or off and see the defaults avoided and the good borrowers refused. Unit tests, also on CI, and smoke tests.

### Fixed

- The label "Home improvement" lost its first letter on phones where text is drawn a little wider, which CI caught after the first push. It now reads "Renovation".

## 2026-12-23: October 2025, advice for the regulator and clearer charts

### Changed

- The five recommendations address the regulator, where the brief puts the analyst, instead of the bank. The first is now to examine how false accounts get opened. It says that the states show where to look, not whom to distrust, and that a fix should hold for every applicant.
- "Bank accounts and accounts opened in someone's name grew most" draws the difference between 2018 and 2022 instead of both totals. The table still has both.
- The weekly chart of late answers marks the week in which the alarm rings and the peak four weeks later.
- New entry image, because the summary's text changed.

## 2026-12-23: October 2025, consumer complaints about one US bank

### Added

- Analysis of 62,516 real complaints to the US regulator (CFPB), May 2017 to August 2023: five scripts and a findings report. Complaints about accounts and cards opened in someone's name rose from 11.9 a month in 2018–21 to 123.4 from March 2022 to June 2023 (10.4 times, 95% CI 9.5 to 11.4), and three states send four to six times their usual share of the bank-account cases.
- A weekly alarm for late answers, tested on the past: it would have rung in the week of 24 May 2021, four weeks before 57.1% of a week's answers were late.
- A check of the file itself: its 1,081 companies and its response days are random, and the complaints match those of a single bank. The Method tab shows the test.
- Dashboard with six tabs and the seventh gallery entry (`practice`), with its image, card and link preview. Unit tests, also on CI, and smoke tests.

## 2026-12-23: charts drawn again when the font comes late

### Fixed

- The page waits at most 1.5 seconds for its font. When the font came later, charts kept the label widths of the fallback font, and long names were cut off at the left edge: "Out-of-Pocket Led" and "Burnout, 2022–2024" in November on phones. Every chart in the six dashboards is now drawn again when the font arrives (`lib/font.ts`, the same file in each), so labels end up where they are on a fast connection. Filters, tabs and the scroll position stay as they are.
- One label in April's Method tab was always 1 px short on phones; horizontal charts leave 4 px more for names there.

### Added

- Smoke tests that hold the font back for 4 seconds and expect every chart label in the same place as with the font in time. Unit tests for a font that is in time, late or missing.

## 2026-12-23: December 2025, Long Beach animal shelter, on real data

### Added

- Analysis of 52,343 stays at the City of Long Beach's shelter, 2017 to 26 November 2025: four scripts and a findings report. Young kittens leaving alive rose from 62.7% (2017–18) to 84.3% (2021–25). Those arriving from July to November still do worse than spring ones, 53.0% against 73.1% in the first week of life; closing that gap is worth about 42 kittens a year (95% CI 32 to 52).
- Like-for-like rates: adult cats fell from 81.4% to 64.0% since 2019 as recorded, and are level for the same mix of cats. Of the 10.4 points fewer lost dogs going home, 2.3 remain for the same mix of dogs.
- Dashboard with five tabs and the sixth gallery entry (`practice`), with its image, card and link preview. The file's adoptions match the figures the city published for 2018 and 2022.
- `Entry.data` (`'synthetic'` or `'real'`) and `Entry.source`; the notes on images, previews and dashboards follow them, and tests check that the alt texts say the same ([ADR 0011](docs/adr/0011-real-data-is-labelled.md)).
- Unit tests, also on CI, and smoke tests for the new dashboard. A test refuses animal numbers, names, addresses and coordinates in the published data.

### Changed

- The site's footer no longer says that all data is synthetic, but that it is unless an entry says otherwise.
- The preview image of the home page follows the new wording.

## 2026-12-23: Link previews show the card's chart

### Changed

- The preview image of each entry and dashboard shows the whole chart of its gallery card; the home page's shows the three newest cards. `npm run og` now draws from the card images, and the test for outdated previews follows them.

## 2026-12-23: Gallery cards show one readable chart

### Added

- A card image per entry (`Entry.card`): one chart with its title at 4:3, taken from the built dashboard by `npm run cards`. The entry page keeps the full image.
- Tests for the card images: file, stated size, shape, "synthetic" in the alt text, and which image each page shows.

### Changed

- April: the recommendations appear in full once (Summary) instead of also on the Method tab.
- All dashboards: the "Table" button has a larger tap area, without looking larger.

### Fixed

- December: on phones the turnover and headcount charts showed one date or none on the axis; every half-year or year is now marked.

## 2026-12-23: Tooltips stay on the screen, April labels

### Fixed

- All dashboards: a tooltip stays inside its chart and wraps long lines. On phones it ran off the screen in April (129 px), November (105 px), October (79 px) and December (13 px).
- All dashboards: "Gallery entry", "Findings" and "Source" in the header have a 32 px tap area instead of 16 px, without moving the page.
- April: group names on the Method tab wrap on phones instead of being cut; "John Park" no longer sits on the dashed line; "Real data" no longer touches the axis on phones.

### Changed

- April: the second action reads "12.0 h slower than the other 40 in 2023–24"; finding 5 says that the one month of 48 outside its range is about the number of movements (for durations it is two).

### Added

- Smoke tests on a phone: tooltips stay on the screen in all five dashboards, and header links are at least 24 px tall.

## 2026-12-23: March–April 2026, maritime terminals

### Added

- Analysis in `challenges/2026-04-maritime-terminals/`: terminals, causes, Suez and volume, and data checks. Findings: the 66.9 hours between the slowest and fastest terminal are less than random shuffles give (74.6); the ten fastest terminals of 2021–22 were 12.0 hours slower than the rest in 2023–24; no factor explains a duration; the Suez blockage left no trace; movements rose 40%.
- Dashboard with five tabs. The Terminals tab asks the reader to find the real ranking among five shuffled ones; pointing at a terminal marks it in the other chart.
- Fifth gallery entry (`practice`), dated April 2026, with its image and link preview.
- Unit tests, also on CI, and smoke tests for the new dashboard.

## 2026-12-23: May, November and December, decision first, linked charts, one meaning per colour

### Added

- The first tab of each dashboard opens with the decision and the next actions, each with its number, interval or condition and a link to the evidence. December: about 287 fewer store resignations a year (95% CI 192 to 383). November: the UK's wait at 1.99 times its 2019 level. May: $4,032 of MRR a month from flagged users, about $39 a month from a retention offer (95% CI $19 to $60), at most about $526 from upgrades.
- Linked charts: pointing at a country (November), a store (December) or an artist (May) marks it in the other charts of the tab. In November selecting a country opens its page, and tables link every country.
- Unit tests for the links and for ADR 0010; smoke tests for the links and the decision in each dashboard.

### Changed

- Four KPIs instead of six on the first tab, and the findings next to the chart. May's health scorecard sits in one row under them.
- Charts recoloured under ADR 0010: no green or amber; red only for stores that rose and the contact centre (December) and flagged accounts (May). Lines of six WHO regions use four colours, then the same dashed.
- November and December: the short recommendations no longer repeat the number that now stands above them.
- December's turnover before against change, and November's tax-funded systems, moved out of "More detail" to sit next to the chart they are linked with.
- November Countries: the first chart's title is about emergency departments, the line drawn in blue.
- Gallery images, their descriptions and the link previews of the three entries.

### Fixed

- November: the axis name under "No region is rising much faster than the others" was cut off.

## 2026-12-23: October 2026, decision first, linked charts, one meaning per colour

### Added

- Summary: the decision as the headline, and three actions with their value a year: £279,000 from the three stores to review (95% CI £259,000 to £299,000), £519,000 from the weekend trial (£483,000 to £549,000), £865,000 of loyalty rewards at stake. Computed in the scripts and checked against the findings.
- Charts of stores are linked: pointing at a store marks it in the others, selecting it opens its page. Tables link every store.
- ADR 0010: a colour in a chart has one meaning, with a unit test.

### Changed

- Summary: four KPIs instead of six; the findings sit next to the chart, and the short recommendations became the decision and its actions.
- October charts recoloured: 57 of 60 stores are grey and the three to review red; London, weekends and bank holidays blue; amber only on numbers.
- The new-site calculator keeps its values when you leave the tab and come back.
- Gallery image, its description and the link preview.

## 2026-12-22: October 2026, one store, a range, what 80% means

### Added

- "One store" tab: pick a store (or link to it with `#store/Name`; the Stores tab links the three to review) to see its profit with its interval, its rank on rent and staffing, what sales, rent and staffing add against the average store, and its profit by quarter. South London Corner earns £13,826 a month less than the average store, £10,482 of it from staffing.
- New-site calculator: the likely monthly average over a year (95%) and the months with a loss. The spread behind it, £10,600 a month, predicts a loss in 15.6% of store-months, the share the 60 stores had.

### Fixed

- Names left of horizontal charts keep a 12 px margin on wide screens too, in October, November and December. ECharts' estimate was about 6 px short there as well, which left so little room that the longest names were still cut off on Linux; the new smoke test caught it on CI.

### Changed

- The finding that rent and staffing explain 80% of the differences in profit now says that costs are part of the profit sum, so some link is certain, and that the finding is that sales do not make up for them. The exact split is in the findings and the script.
- Gallery image and link preview retaken.

## 2026-12-22: chart labels no longer cut off

### Fixed

- May, November and December now wait up to 1.5 seconds for their font before drawing, as October did: charts measured with a fallback font gave names too little room. With a font arriving 0.7 seconds late, November and December cut off up to 7 labels on a tab; May had none.
- On phones (charts under 420 px), horizontal charts in October, November and December take the room for their names from the longest name. ECharts' own estimate was up to 19 px short ("Kingston upon Thames" in December's store chart).
- November: the "vacancy rate" axis name no longer starts left of its chart on phones.

### Added

- Smoke tests that load four tabs with a late font and fail when a label starts outside its chart; a unit test for the room given to names.

## 2026-12-22: October 2026, Sunrise Coffee Chain

### Added

- `challenges/2026-10-sunrise-coffee/`: the brief in our own words, analysis scripts, `analysis/findings.md` and the dashboard (Summary, Stores, Loyalty, Revenue mix, Calendar, New sites, Method). Not submitted, so `practice`.
- Main findings: store sales differ no more than chance would make them, while rent and staffing explain 80% of the differences in profit (margin 27.4% in the lowest-cost quarter of stores, 10.0% in the highest); London makes 8.5% because of its rent; loyalty adoption goes with no extra sales (+£5 a month for 10 points, 95% CI −£526 to +£536); weekends sell 25.4% less with the same staff hours.
- New sites tab: a calculator for rent, staffing and sales, with every store against the 20% margin line.
- `05_dashboard_data.py` fails when a number quoted in the findings is no longer the computed one.
- Gallery entry with its image and link preview; the dashboard's unit tests run on CI; smoke tests for its seven tabs and the calculator.

### Notes

- The data has no Retail-Park stores and only two Transport-Hub stores, so formats are shown but not ranked. The dataset's own status label disagrees with its dictionary in 600 of 1,440 rows and is worked out again.
- The dashboard waits up to 1.5 seconds for its font before drawing: charts measured with a fallback font cut off long store names.

## 2026-12-22: link previews, titles and sitemap per page

### Added
- [Spec](docs/specs/link-previews.md).
- `src/lib/meta.ts` and `scripts/build-pages.mjs`: the build writes an `index.html` per entry and adds description, canonical, Open Graph and Twitter tags to the home, entry and dashboard pages.
- `npm run og` (`scripts/og-images.mjs`) draws the preview images in `public/og/`; a test fails when an entry's text or gallery image has changed since.
- `sitemap.xml`, named in `robots.txt`.
- Tests: `meta.test.ts`, and smoke tests of every page's raw HTML. Checked on the live site the same day.

### Fixed
- Entry pages were served with the home page's title and a canonical URL pointing to the home page.

## 2026-12-22: annotations, last intervals, fewer repeats

### Added
- [Spec](docs/specs/2026-12-annotations-and-last-intervals.md).
- `callout()` in `src/lib/panels.ts` (identical copies) marks points on a chart. November: ICU peak and ED low, excess deaths peak and latest quarter, burnout and vacancy peaks, the year UK waits passed the EU's, the UK burnout peak, each country's peak quarter. May: the December 2024 reconciliation batch.
- May `11_cancellation_intervals.py`: 95% intervals behind recommendation 2, resampling whole users. Sessions are 14% shorter before a cancellation (8% to 19%); $12.91 of MRR a month does not come back ($6 to $20), from only 13 cancellations; saving a quarter keeps $39 ($19 to $60). Shown on Opportunities and Listening when no filter is on.
- November `07_countries.py`: 95% t intervals over each country's regions, shown on the Countries KPIs.
- Tests: 92 November, 318 May, 73 December.

### Changed
- Countries: titles say "not clearly different from all regions" when the average lies inside the country's interval (vacancies in 18 countries, 2024 burnout in 26), and those KPIs have no judgement colour. The phase chart names its lines at their ends.
- About 40 "why" texts no longer repeat their title.
- Gallery images retaken.

### Removed
- The MRR sparkline on May's Executive tab, directly above the MRR chart.

### Fixed
- Clipped or colliding chart text: axis names in four charts, store names and the "Comparison sites" label on the store chart, the eNPS legend, x labels on two Fraud charts.

## 2026-12-21: folded detail, May titles under filters

### Added
- [Spec](docs/specs/2026-12-fold-and-filtered-titles.md).
- `src/components/MoreDetail.tsx` in each dashboard (identical copies): "More detail · N more", closed by default, styled like the full findings fold.
- May: `headline` on `ChartCard` and `Panel`, set on the 22 cards whose title states a finding. When the chart follows a narrower selection (a supported filter, or the fraud switch outside Fraud & Risk), a line under the title reads "Title: all users, all months; the chart follows your selection".
- Tests: the folds in each dashboard and the May title line with and without filters (316 May, 89 November, 73 December).

### Changed
- Folded, with three or more cards left open: November Pandemic shock (5 folded) and Electives (5); December The reset (4) and Losing people (4); May Fraud & Risk (7) and User Segments (3). Tall cards go first in their grid; in The reset the difference-in-differences card leads.

## 2026-12-21: direct labels and fewer colours

### Added
- [Spec](docs/specs/2026-12-direct-labels.md).
- `src/lib/labels.ts` in each dashboard (identical copies): a chart whose legend names only lines gets end labels in the line colours and no legend, when it is 420 px or wider and the names take under 30% of the width. Labels of lines that end close together are nudged at least 13 px apart. Applied in `EChart.tsx`, so options and tables are unchanged.
- Tests for the helper in each dashboard (314 May, 88 November, 72 December).

### Changed
- November: burnout against vacancy is one colour with a labelled fitted line (was seven year colours); the "2019 level" label on the Nordic chart moves to the left end, clear of the line labels; the scatter's x-axis name has room.
- December: eNPS by wave shows Store and the contact centre in colour and the other groups in grey; absence by quarter shows earlier years in grey and the latest in the accent colour.
- Gallery images for November and December retaken (same sizes).

## 2026-12-21: headline titles, short May summary, readable small text

### Added
- [Spec](docs/specs/2026-12-headlines-summary-contrast.md).
- May `findings.md`: "In short" and "Recommendations in short"; the parser publishes `short_findings` and `short_recommendations`.
- Tests: the May short lines (one per top item, under 260 characters) and the fold; in each dashboard, no text under 11 px and no faded muted text (308 May, 82 November, 66 December).

### Changed
- Chart titles state the finding: 33 in November (five on the Countries tab, following the chosen country), 23 in December, 22 in May. November and December titles read their numbers from the data; May's follow the whole dataset, without numbers, because its charts follow the filters. Charts with no single point (pickers, heatmaps, cohort grid, scorecard, levers) keep descriptive titles.
- May Executive: "In short" and "Recommendations in short" panels; the full top three fold under "Findings and recommendations in full".
- Muted text colour `#8a8a8a` → `#a3a3a3` in the three dashboards, their chart themes and the gallery; `text-muted/70` and `/80` removed; `text-[10px]` → `text-[11px]`.
- Smoke test for the chart-to-table switch follows the new May MRR title.
- Gallery images retaken: May 1600×1170, December 1600×1360, November 1600×1353; May alt text.

## 2026-12-21: KPI sparklines, two panels, 95% intervals

### Added
- [ADR 0009](docs/adr/0009-intervals-and-no-dual-axes.md) and [spec](docs/specs/2026-12-sparklines-panels-intervals.md).
- Interval helpers (`fisher_ci`, `boot_ci` resampling whole units, `wilson_ci`, `check_ci`) in each analysis's `common.py` / `scope.py`.
- November: intervals for the recovery-driver correlations (all four cuts), burnout and vacancies (pooled 0.50–0.65, within countries 0.71–0.75), the ED gap (10.8 points, 10.0–11.8), excess deaths after the pandemic (8.3–12.3), and the UK ÷ EU wait (1.25–1.45), spending (0.82–0.91) and vacancy ratios (1.49–1.85).
- December: intervals for the reset effect (−15.9 points, −21.2 to −10.7, resampling sites), resignations avoided (192–383 a year), first-year resignation by source (Wilson) and the store eNPS correlations.
- May: intervals for the upgrade rate after a heavy Free month (12.8–17.7%) and after none (4.2–7.6%), resampling users.
- `components/Sparkline.tsx` and `lib/panels.ts` (`twoPanels`, `intervalSeries`, `withCi`, `ciRange`) in each dashboard.
- Tests: no chart view has more value axes than grids (November), no tab uses a second y axis (May), sparklines and their labels, intervals in data and tables (306 May, 65 December, 81 November).

### Changed
- KPI sparklines: November Summary (6), Electives, Spending, Workforce and Countries tiles; December headcount, store turnover, absence and the reset effect; May MRR, following the filters.
- Two panels instead of two value axes: May MRR decomposition, sessions by hour and by weekday, monthly listening, release year; November readmissions and length of stay, burnout and vacancies, beds and deaths.
- November "what explains recovery" chart is now dots with 95% whiskers; first-year resignation by source (December) and the correlation levels (November) get whiskers.
- `findings.md` of all three challenges: intervals beside these numbers and a method note on how they were made; November recommendation 1 says the drivers show "no clear link" rather than none.
- November `compact.ts` leaves the inner edges of stacked panels alone.
- Gallery images retaken: May 1600×1274, December 1600×1339, November 1600×1348.

## 2026-12-21: dashboard UX, KPI colour, phone tabs, short summaries

### Added
- [ADR 0008](docs/adr/0008-kpi-colour-means-a-judgement.md): a KPI's colour is a judgement; sizes and counts are neutral.
- `lib/useTabBar.ts` in each dashboard: keeps the selected tab in view in the phone tab bar and scrolls to the top of a new tab.
- December `findings.md`: "In short" and "Priorities in short"; November: "Recommendations in short". Both `06_dashboard_data.py` publish them and assert one short line per item, under 260 characters.
- Tests: KPI tone in all three dashboards, the short summaries (302 May, 62 December, 47 November); a phone smoke test per dashboard that the tab bar is one sticky row and a tab change scrolls up.

### Changed
- KPI tiles in all three dashboards: tone `neutral | good | warn | bad`, default neutral. Neutral now: May MRR, revenue per user, listening hours, skip rate; December headcount and absence rate; November spending, growth and the burnout correlation. Now red: November's elective wait rise. Now green: November's Nordic recovery, December's store turnover results.
- On phones (below 768 px) the tab bar of every dashboard is one row that scrolls sideways and sticks to the top; from 768 px up nothing changes.
- December and November Summary: the short lines; full findings and recommendations fold into "Findings and recommendations in full".
- Gallery images retaken: May 1600×1238 (now with its footer), December 1600×1303, November 1600×1296.

## 2026-12-21: smoke tests wait for dashboard data

### Fixed
- Smoke tests against the live site failed now and then (about 3 in 56 May phone runs with 8 workers): the page was still on "Loading data…" after Playwright's default 5-second wait, since every test downloads and parses May's 1.6 MB data file. A single load takes about 0.5 s, so visitors were not affected. `e2e/smoke.spec.ts` now opens every dashboard through `openDashboard`, which waits up to 30 s for the data before any check; `playwright.config.ts` gives each test 60 s when `BASE_URL` is set. 84 of 84 repeated May phone runs and three full live runs pass.

## 2026-12-21: November 2026, recovery drivers and a weighting check

### Added
- Electives tab: "Vacancies and spending do not explain who recovered" (country correlations with and without the United Kingdom) and a vacancy-against-recovery scatter. From `02_electives.py` (`drivers`, `drivers_scatter`), which asserts that no measure explains recovery without the UK.
- Pandemic shock tab: beds and all-cause deaths per 1,000 by year (`01_shock.py`, `slow_by_year`).
- Method tab and `findings.md`: a weighting check, the headline numbers by region, by country and by population (`07_countries.py`).
- 4 dashboard tests (46 in all).

### Changed
- Recommendation 1: from "a workforce problem, tie funding to vacancies" to "find the UK's own cause before funding any one", because the vacancy link is the UK alone. Top finding 2, the elective detail, a method note and the weighting caveat say so. Gallery image retaken, now 1600×1486.

### Fixed
- `06_dashboard_data.py` docstring now names `07_countries.py`.

## 2026-12-21: November 2026, countries and a shorter summary

### Added
- `analysis/scripts/07_countries.py`: per-country phase, year and quarter means for the dashboard, with the same for all regions and the EU members, and checks against the other scripts (UK wait 1.99× its 2019 level, excess deaths 15.1; all regions 1.88×).
- Countries tab: a country picker kept in the hash (`#countries/Japan`), six KPIs against all regions, five charts (acute care by phase, excess deaths by quarter, elective wait, vacancy rate, burnout) and a table of the key measures for every country. 4 dashboard tests (42 in all); the smoke tests cover the new tab, including phone width.
- `findings.md`: an "In short" section, one sentence per top finding.

### Changed
- Summary tab: one line per finding; the full findings are folded into "Findings in full, with every cut". Gallery image retaken, now 1600×1423.

## 2026-12-21: November 2026, excess deaths, health system model, diabetes

### Added
- Excess deaths in `01_shock.py` (by quarter and by country) and two Pandemic shock cards: by quarter with the phases shaded, and every country after the pandemic. Peak 31.7 per 100,000 in 2021 Q1, 10.3 Post-Pandemic, 5.9 by 2024 Q4; the United Kingdom fifth highest (15.1), Mexico the only country below its expected level.
- Health system model in `02_electives.py` and two Electives cards: the median rise and 2024 level per model, and the 12 Beveridge systems in 2024. No pattern by model; the United Kingdom is the slowest of its own model.
- 4 dashboard tests (38 in all).

### Changed
- Findings: excess deaths in the headline table, finding 1 and recommendation 3; the model comparison in finding 2, recommendation 4, a detail table, method notes and a caveat.
- Gallery image retaken (the Summary findings changed); now 1600×1712.

### Fixed
- Diabetes is age-adjusted in the dataset, not a crude rate like cardiovascular disease and cancer. Finding 5, recommendation 5, the caveat on true incidence and the disease charts no longer treat the two rises as the same kind.

## 2026-12-21: November 2026 analysis, dashboard and entry

### Added
- `challenges/2026-11-health-systems/`: `BRIEF.md` (practice: the deadline had passed; the corrected dataset reissue), `analysis/scripts/` (`common.py` with the row-count and country checks, then `01_shock.py` to `05_disease.py`) and `analysis/findings.md`. Every number is a mean of rows, as the brief's AVERAGE measures; the United Kingdom is compared with the 10 EU members, never with `is_eu_member` FALSE. Findings: ICU occupancy 72.3% → 81.8% in the acute phase, emergency departments lowest in Recovery (65.1%) and still 10.8 points short; elective waits 1.88× in 2021 (27 of 32 countries at least 1.5×, only the Western Pacific less), the Nordic countries and Germany back within 4–12% of 2019 by late 2022, the United Kingdom 1.99× its own 2019 level and 1.35× the EU in 2024; spending 0.86× the EU every year; burnout peaking in 2022 and correlating with vacancies at r = 0.58 (0.73 within countries, 0.16 between); United Kingdom vacancies 1.66× the EU; chronic disease rising at the same pace in every region, recorded cancer falling in low-income countries.
- `challenges/2026-11-health-systems/dashboard/`: copied from the December dashboard (data loaded at runtime, Table switch, compact layout for narrow charts). Seven tabs: Summary, Pandemic shock, Electives, Spending, Workforce, Disease trends, Method. Every chart's description reads its numbers from the data (`facts.ts`). `06_dashboard_data.py` collects the outputs (171 KB, aggregates and fictional region codes only, no row identifiers). 34 unit tests.
- Gallery entry `2026-11-health-systems` (practice) with the Summary tab as its image (`public/entries/2026-11-health-systems.webp`, 1600×1585). December stays the newest entry.
- Smoke tests for the November dashboard: every tab draws its charts without errors and fits a phone width; the gallery entry links to it.
- `docs/specs/2026-11-health-systems.md`: the spec for the November entry.

### Changed
- CI also runs the November dashboard's unit tests.

## 2026-12-21: December 2026, narrow charts

### Fixed
- On phones and in the three-column grid on 1280 px screens, category labels collided, the eNPS legend covered the lines and long legends were cut off. Charts narrower than 420 px now get a compact layout (`src/lib/compact.ts`, applied in `EChart.tsx`): one scrolling legend line at the top, labels wrapped to their slot at 9–10 px, value labels dropped when four bars share a group, reference-line labels at the right end. Wider charts are unchanged.

### Added
- `src/lib/compact.test.ts` (60 dashboard tests in all).

## 2026-12-21: December 2026, performance and dismissals

### Added
- `analysis/scripts/07_performance.py`: voluntary turnover by latest performance rating (whole window and before/after), Strong and Outstanding leavers a year, involuntary turnover by site type, reason and period, all-leaver difference-in-differences, failed probation by source.
- `analysis/findings.md`: "Who leaves: performance and dismissals" section and two headline rows; finding 1 now says dismissals did not replace resignations.
- Dashboard, Losing people tab: "Who resigns, by latest performance rating" and "Resignations fell; dismissals did not rise", with tests (53 dashboard tests).

### Changed
- `06_dashboard_data.py` includes `performance.json`. Gallery image retaken (1600×1643).

## 2026-12-21: December 2026, evidence and method

### Added
- Reset tab: store survey statements per wave, and a scatter of each store's Pre-Reset turnover against its change, sized by headcount.
- Method tab: month-end headcount by month and site type, how the numbers are measured, and what the data cannot show (read from `analysis/findings.md`).
- `01_reset.py`: correlation of a store's Pre-Reset turnover with its change; `02_turnover.py`: month-end headcount by month and site type, checked against 2,801; `06_dashboard_data.py`: method and caveat bullets.
- Tests for the new claims, views and tab (50 dashboard tests).

### Changed
- `analysis/findings.md`: method notes add the periods, the reset in people, first-year resignations by source and recruitment measures.
- Gallery image retaken (the tab bar now shows Method).

## 2026-12-21: December 2026, the reset in people

### Added
- `01_reset.py`: resignations a year the reset is worth (about 287: 441 actual against 728 on the comparison sites' trend) and requisitions opened a month by site type before and after (stores 78.3 → 48.6).
- `02_turnover.py`: turnover by service and by age band, before and after, stores against the comparison sites, and store first-year turnover by source before and after.
- Dashboard: a KPI row on The reset tab and two cards on Losing people (early leavers and age bands before and after the reset). `src/lib/facts.ts` and `facts.test.ts` (44 tests in all).

### Changed
- `analysis/findings.md`: headline row for the 287; finding 3 now says the reset helped first-year and young store colleagues most while the channel gap stayed; recommendation 4 aims first-year support for under-25s at the contact centre and distribution centres, where 18–24-year-olds now leave fastest (52.4% against 39.2% in stores); recommendation 1 adds the 287.
- Dashboard chart descriptions no longer carry typed numbers: they read them from the data, so a regenerated dataset cannot leave the text behind. The points KPIs use a real minus sign.
- Gallery image retaken with the new findings (1600×1580).

## 2026-12-21: December 2026 dashboard and entry

### Added
- `challenges/2026-12-wealdmere/dashboard/`: Vite + React + TypeScript + Tailwind 4 + ECharts, like May (ADR 0003). Six tabs in the URL hash: Summary (six KPIs, store against comparison-site turnover with the rollout shaded, top findings and 2027 priorities), The reset (site types before and after, leaving reasons, every store's change, eNPS by wave, store eNPS against the next six months' turnover), Losing people, Recruitment, Absence and Pay gap. Every chart card has a note on its measure and cut and a Table switch; every page carries the synthetic data footer. 38 unit tests.
- `analysis/scripts/06_dashboard_data.py` collects the outputs and the findings' top findings and recommendations into one file, with checks; `dashboard/scripts/build-data.mjs` copies it to `src/generated/data.json` (57 KB, committed, aggregates only, ADR 0004) and refuses any identifier key. Survey results under 10 responses are never included.
- Gallery entry `2026-12-wealdmere` (practice) with the Summary tab as its image (`public/entries/2026-12-wealdmere.webp`, 1600×1470, 211 KB).
- Smoke tests for the December dashboard: every tab draws its charts without errors and fits a phone width; the gallery entry links to it.

### Changed
- CI also runs the December dashboard's unit tests.

## 2026-12-21: December 2026 analysis

### Added
- `challenges/2026-12-wealdmere/`: `BRIEF.md` (practice: the deadline had passed), `analysis/scripts/` (`common.py` and `01_reset.py` to `05_pay.py`, one per analysis area) and `analysis/findings.md`. Turnover is built from the monthly snapshots and leaver dates, as the brief asks. Findings: the reset (stores −17.4 points, comparison sites −1.5), store leaving reasons and eNPS, first-year resignations by channel (referrals 20.7%, job boards 53.7%), 18–24 turnover, time to fill and offer acceptance, absence (distribution centre nights 5.80% against 2.71%), and a 6.3% median pay gap that comes from grade mix, not pay within grades.
- `docs/specs/2026-12-wealdmere.md`: the spec for the December entry (analysis, dashboard, gallery entry).

## 2026-12-20: May 2026 image

### Changed
- `public/entries/2026-05-music-streaming.webp` retaken from the live dashboard's Executive tab (139 KB): the top findings and recommendations carry today's corrections (cancellation cost, shorter sessions before a paid cancellation, upgrades from Free). The recommendations card is longer, so the image is now 1600×1190 (was 1150); `src/data/entries.ts` follows.

## 2026-12-20: headline churn numbers

### Changed
- `analysis/findings.md`: the headline "Share of a mature cohort that eventually cancels: about half" counted every churn event; it is now "2021 signups who cancelled a paid plan and never came back: 5.2%". Top finding 3 said users skip 20% more and have 20% shorter sessions before cancelling; on paid cancellations and paid-tier sessions, sessions are 14% shorter (85 s against 99 s) and skips do not change. Recommendation 2 now flags a 15% drop below a user's own session length instead of a skip threshold. The "Listening before a cancellation" section and the "holds for both" line follow.
- `01_revenue_subscription.py` and the `pre_churn` cube: paid cancellations, paid-tier sessions, against paying users who never cancelled a paid plan (185 checks, all pass).
- `09_cancellation_cost.py`: `signup_cohorts` by year (any churn event, paid cancellation, lost, stopped listening).
- Listening tab, "Listening before a cancellation": text and labels for the new comparison.
- `docs/specs/2026-05-cancellation-cost.md`: follow-up section.

## 2026-12-20: upgrade lever

### Added
- `10_free_upgrades.py`: every Free stretch (first, from signup; later, after a downgrade or cancellation), monthly upgrade rates for light (0–5 sessions in the previous 30 days) and heavy listeners, users on Free now by stretch and recent listening, and the lever (`lever` in `free_upgrades.json`).
- Cube `free_lever` (segment × stretch × heavy) in `06_filter_cubes.py`, with checks (185 in all, all pass).
- `docs/specs/2026-05-upgrade-lever.md`; a "Changes" note in `docs/specs/2026-05-opportunities.md`.

### Changed
- `upgradeLever`: with the new cube, light Free listeners now close a share of the gap to heavy listeners' monthly rate (default all of it); the result is the extra paying users after a year, valued at the average paid MRR. 227 light listeners, 42 more paying users, $526 a month ($327 without flagged users). Older data keeps the old lever.
- Opportunities card "Upgrade light Free listeners": light listeners now, monthly rates, slider "Gap to heavy listeners closed".
- `analysis/findings.md`: the opportunity sizes said lifting light Free listeners from 49.6% to 60% adds about $300; they now give the monthly lever ($526), its stretches and its caveats (it brings upgrades forward; it assumes listening causes upgrades). Next step 1 asks to test that.
- Opportunities and App tests for the new lever.

## 2026-12-20: Free upgrades

### Added
- `analysis/scripts/10_free_upgrades.py`: Free signups' 30-day blocks until the first upgrade, upgrade rate by sessions in the previous block (user-driven and reconciliation), listening traits, a one-year cohort and the old figure on Free-only sessions. Runs for all users and without flagged users.
- Cube `free_months` (segment × sessions bucket) in `06_filter_cubes.py`, with checks (161 in all, all pass).
- Segments tab: "Upgrades from Free by last month's listening", replacing the "Free-to-paid conversion" panel when the cube is there.
- `freeMonths` in `src/lib/views.ts`; 3 view tests and 1 tab test.
- `docs/specs/2026-05-free-upgrades.md`.

### Changed
- `analysis/findings.md`: "Heavy Free listeners upgrade more" said 74.7% of heavy and 49.6% of light Free listeners upgrade. It now explains that this compared users who are Free now (all its upgraders had dropped back) and counted their paid-tier sessions, and shows instead that 5.7% of Free users upgrade in the next 30 days after 30 days with no sessions against 15.1% after 16 or more (5.4% and 18.3% without flagged users); how they listen and who they are make little difference, and 87% of Free signups upgrade in the end. Recommendation 3 and the with/without table follow; the opportunity sizes say the upgrade lever still rests on the old measure, and next step 1 is to rebuild it.
- The chart count in the App test is 31.

## 2026-12-20: cancellation cost

### Added
- `analysis/scripts/09_cancellation_cost.py`: churn events, paid cancellations, how many came back, MRR cancelled and MRR not back by month, and a 2024 summary, for all users and without flagged users.
- `mrr_month` cube measures `pcs`, `back`, `not_back`, with checks (131 in all, all pass).
- `cancellationSummary` in `src/lib/views.ts`; an opportunities test without flagged users.
- `docs/specs/2026-05-cancellation-cost.md`.

### Changed
- `analysis/findings.md`: recommendation 2 said cancellations cost about $60 of MRR a month ($14 without flagged users) and to test an offer against that. It now says about 5 paying users a month cancelled, 50 of 63 came back after a median of 62 days, the lasting loss is about $13 a month ($5), each cancellation missed about $35 of revenue, and an offer should be tested against a hold-out group. The Churn section, the with/without table, the opportunity sizes (retention: about $39 after a year instead of $180) and next step 3 follow.
- Revenue tab, "Cancellations by month": paid cancellations, came back, MRR lost and MRR not back, with a 12-month summary.
- Opportunities tab, "Keep cancelling subscribers": the lever counts only paid cancellations that did not come back; the card shows how many came back. `docs/specs/2026-05-opportunities.md` notes the change.

## 2026-12-20: early listeners

### Added
- `analysis/scripts/08_early_listeners.py`: per quartile of first-90-day sessions, any churn event, paid cancellations, upgrades after them, paying now and stopped listening; checks time since signup and signup year. Runs for all users and without flagged users.
- `early_churn` cube measures `paid_cancel`, `came_back`, `paying`, `stopped`, with checks against the script's output (121 checks in all, all pass).
- `docs/specs/2026-05-early-listeners.md`; 3 view tests and 1 tab test.

### Changed
- `analysis/findings.md`: "Early listening and churn" said the heaviest early listeners cancelled most often and that early heavy listening was not a sign a user would stay. It now shows they have the most churn events but 90.3% pay now, 66 of 70 who cancelled a paid plan upgraded again and none stopped listening, because most churn events are Free-to-Free records or pauses between paid periods. Time since signup, signup year and fraud flags are ruled out. Next step 3 now asks to measure churn as paid cancellations without a return.
- Segments tab, "Churn by early engagement": grouped bars for any churn event, paid cancellation and paying now, with a note on the heaviest group.

## 2026-12-20: December upgrades

### Added
- `analysis/scripts/07_december_upgrades.py`: splits upgrades into the last-day batch, other reconciliation and user-driven triggers, compares each December with its year, checks renewals, and describes the batch; writes `december_upgrades.json`. Runs for all users and without flagged users.
- Cube `upgrades_month` (segment × month × kind) in `06_filter_cubes.py`, with three new checks (73 in all, all pass).
- Revenue tab: "Upgrades by month, by trigger", stacked monthly bars by kind that follow every filter; the note names the batch and the month without it.
- `upgradesByKind` and `upgradeBatch` in `src/lib/views.ts`, with 3 view tests and 1 tab test.
- `docs/specs/2026-05-december-upgrades.md`.

### Changed
- `analysis/findings.md`: the December bullet said December was the biggest upgrade month every year and left the cause open. It now says the December 2024 peak is a batch of 110 tier changes at 00:00 on 31 December 2024 (76 upgrades, 34 downgrades, 99% reconciliation, each matching the user table), worth $500 of the $8,139 current MRR; without it the month had 38 upgrades against 26.5 a month. Earlier Decembers are no real peak (December 2022 was not even the top month for upgrade MRR), with no sign of a campaign or of renewals. Next step 2 now asks what reconciliation corrects.
- The chart count in the App test is 30.

## 2026-12-20: data file and smoke tests

### Added
- `DataLoader` (`src/components/DataLoader.tsx`): fetches the data, shows "Loading data…" until it arrives and "The data could not be loaded." with a "Try again" button if it fails; 3 unit tests.
- Playwright smoke tests (`e2e/smoke.spec.ts`, `playwright.config.ts`), desktop and phone width, against `vite preview` of `dist/` or `BASE_URL`: the gallery links to the dashboard; on each of the seven tabs every chart draws an SVG with marks, with no "could not be drawn", "Data not available", console error or failed request; the data comes as its own file and the code stays under 1.2 MB; the table switch; `?country=FR` gives $944 MRR; no tab is wider than a phone. 29 checks, all pass.
- Scripts `test:e2e` (build, then smoke tests) and `test:e2e:live` (against `BASE_URL`); `@playwright/test` as a dev dependency.
- ADR 0006 (data loaded at runtime), ADR 0007 (smoke tests with Playwright), spec `docs/specs/2026-05-loading-and-smoke-tests.md`.

### Changed
- `main.tsx` imports `generated/data.json?url` instead of the data itself. Vite emits `assets/data-<hash>.json` (1.5 MB, 305 KB gzipped) and the JavaScript bundle drops from 2.4 MB to 0.92 MB (297 KB gzipped). The chunk warning limit goes from 1,500 to 1,000 KB.
- CI runs the dashboard's own 288 unit tests (before, only the gallery's 21 ran and the dashboard was only type-checked), then the smoke tests after the build, uploading traces on failure.

### Fixed
- The dashboard page had no favicon, so each visit asked for `/favicon.ico` and got a 404 (found by the smoke test); it now uses the gallery's `/favicon.svg`.
- Smoke test, size budget: on the live site a script response that redirects has no body and broke the check; the budget now counts only the site's own scripts with a 2xx status. All 29 checks pass against datadna.vvizh.com.

## 2026-12-19: charts as tables

### Added
- A "Table" / "Chart" switch (`aria-pressed`) in the header of all 29 chart cards. The table is a real `<table>` with a hidden caption, column and row headers, right-aligned tabular numbers and a sticky header, scrolling inside the chart's height.
- `src/lib/chartTable.ts`: turns the ECharts option a card already builds into a table (bar and line charts on either axis, heatmaps, pie, sankey), so the table always matches the chart under every filter. Values use the series or chart tooltip formatter, else the unit of the value axis with exact values (dollars with cents, percentages with one decimal), else plain numbers.
- `pctValue` in `charts/common.ts`, and series formatters for revenue share by tier, cohort retention, fraud share by hour and the Opportunities levers, so their tables carry units.
- Tests: 9 unit tests for `chartTable` (one per chart shape, formatter order, a property test on row width) and 4 app tests (switching and back, following a country filter, no switch without data, every chart card on every tab gives a table).
- `docs/specs/2026-05-chart-tables.md`.

### Fixed
- At 375 px the Content and Listening tabs were 423 and 479 px wide: the Top 20 artists and tracks and Engagement by tier tables stretched their grid column. Cards and panels now get `min-w-0`, so wide tables scroll inside the card.

## 2026-12-19: user-history filters

### Added
- `06_filter_cubes.py`: four cubes, `free_conv`, `early_churn`, `pre_churn` and `migration`, keyed by segment like the others. Thresholds and quartiles stay those of the population shown (heavy Free listener: 97 sessions for all users, 60 without flagged users), so a filter only adds up users. The script checks them against both runs' tables (70 checks, all pass). `data.json` grows by about 37 KB.
- `freeConversion`, `churnByEngagement`, `preChurn` and `migrationMatrix` in `src/lib/views.ts`, with tests: no filter equals the fixed tables for both populations, countries add up to the whole, a filter keeps the threshold, the date range is ignored.

### Changed
- Segments: free-to-paid conversion, churn by early engagement and tier migration follow country and tier; Listening: listening before a cancellation follows them too. A tier filter without Free says "No Free listeners in this selection".
- Opportunities: the upgrade lever follows country and tier, valued at the average paid MRR of the selected markets; it is no longer labelled "all markets" or left out of the total. Unfiltered it is unchanged (+$302 at 60%).
- `docs/specs/2026-05-filters.md`: new section on the user-history cubes; `docs/specs/2026-05-opportunities.md`: upgrade lever rules.

### Fixed
- Segments: the free-to-paid tooltip said "97 or more sessions" also with flagged users excluded, where the threshold is 60; it now reads the threshold from the data.
- An Opportunities property test assumed every selection already upgrades above 30%; it now checks that a target at today's rate adds nothing and a higher target never adds less.

## 2026-12-19: leakage by artist

### Added
- Fraud tab: "Royalty leakage by artist", beside the track card (side by side from 1280 px). The 15 highest-earning artists, each artist's session revenue split into revenue from flagged accounts and from other users, with the flagged share on each bar. The note covers all 377 artists: flagged accounts bring 81.2% of the revenue of the top 20 artists against 67.7% of all revenue; 255 artists get more than half their revenue from flagged accounts, 30 more than 90%.
- `artistLeakage` and `artistLeakSummary` in `src/lib/leakage.ts`, with 4 tests (a worked example, an empty case, a property test that flagged and other revenue add up, and the generated data's numbers) and a tab test.

### Changed
- `analysis/findings.md`: per-artist leakage under "Most-played tracks and artists"; next step 4 now asks for the royalty rate per play, since the split by artist is done.

## 2026-12-19: entry image

### Changed
- `public/entries/2026-05-music-streaming.webp` retaken from the live dashboard (still 1600 × 1150, footer visible); the tab bar now includes Opportunities.
- The entry's alt text mentions the country, tier and month filters and the Opportunities tab.

## 2026-12-19: opportunity sizing

### Added
- [Spec](docs/specs/2026-05-opportunities.md) and an **Opportunities** tab between User Segments and Fraud & Risk. Four levers in MRR per month at this dataset's size, each with its baseline and assumption:
  - Upgrade light Free listeners: from 49.6% to a target (default 60%) adds about 24 paying users, $302 a month. Follows the fraud switch only.
  - Keep cancelling subscribers: saving a share (default 25%) of the 12 months' cancellations before the end month keeps $181 after a year.
  - Raise paid share in the two weakest markets (UK 60%, Japan 63%) by some points (default 5): $116.
  - Fraud-flagged accounts: $4,032 of MRR that goes if they are removed, shown as a downside.
- A chart of the three gains with their total, and a note on how many times larger the fraud downside is. With a country or tier filter, the upgrade lever is labelled "all markets" and left out of the total.
- `src/lib/opportunities.ts` (pure lever functions on the filter cubes), 6 tests that reproduce the findings' numbers and check the levers grow with their assumptions, and 2 tab tests.

### Changed
- `analysis/findings.md`: "Rough sizes of the opportunities" opens with which lever is biggest; it is the tab's headline. `findings-parser.mjs` maps that section to the new tab.
- The dashboard has seven tabs; the original requirement of six (`dashboard/spec/requirements.md`) is replaced by the spec above.

## 2026-12-19: filter follow-ups

### Added
- Filters in the URL: `?country=FR,JP&tier=Premium&from=2023-01&to=2023-12`, next to `users=genuine` and the tab hash. A filtered view can be shared and survives a reload; values the dashboard does not know (a country name, a month out of order) are dropped. `src/lib/filterUrl.ts`, with a round-trip property test.
- Tab headlines: when filters are on or flagged users are excluded, a line under the headline says it describes all users and all months, and that the cards follow the selection. The headlines come from the findings and do not change with the filters.
- Small groups: when the filters leave fewer than 50 users, a warning says rates and shares can move a lot with one or two users (e.g. Sweden + Family: 18 users), or that no users match.
- Executive KPIs: with filters on, each tile shows the same measure without country, tier or month filters ("Without filters: $8,139"), for the same users (the fraud switch is kept).

### Changed
- Tests start each case with an empty query string, now that filters live there.

## 2026-12-19: filters

### Added
- [ADR 0005](docs/adr/0005-filters-select-users-and-read-cubes.md) and [spec](docs/specs/2026-05-filters.md): filters select users (home country, current tier, fraud flag) and months of activity; cards read additive aggregates ("cubes") and compute rates from the sums.
- `analysis/scripts/06_filter_cubes.py`: writes `analysis/outputs/cubes.json`, counts and sums by user segment and by month, hour, weekday, genre, device, age group or signup quarter. No user IDs. It checks its totals against the other outputs (sessions, revenue, users, MRR, churn events, listeners per tier) and stops if they differ.
- `build-data.mjs` copies the cubes into `data.json` as columns (520 KB, 79 KB gzipped) and refuses a cube with a user ID column.
- `src/lib/cubes.ts` (select and sum cells) and `src/lib/views.ts` (card rows from the cubes, in the shapes the cards already used); 13 tests in `views.test.ts`: with no filter every view matches the fixed tables, two property tests for sums and empty selections, and the committed cubes hold no user IDs.

### Changed
- Cards that now follow country and tier (and the date range where they show months): all six Executive KPIs, the MRR chart and the health scorecard; MRR decomposition, revenue by tier, MRR by country, cohort retention, cancellations; sessions by hour and weekday, monthly trend, skip rate by genre, engagement by tier; genre performance; tier mix by country and age group, lifetime value; fraud share by country, tier, age, device and hour. Cards built on per-track, per-user or rule data (top artists and tracks, playlists, pre-churn listening, conversion, tier migration, fraud rules and leakage) keep their "Not filtered by" note.
- Charts split by a filter dimension (MRR by country, revenue by tier, fraud by country) ignore that one filter and highlight the selection, so the other bars stay visible.
- MRR by country is now by home country: 9 paying users ($109.91 of MRR) last subscribed from another country, so a few markets move by up to $40. Revenue share and paid share are by home country too.
- The MRR line is MRR at each month end (the sum of subscriptions), so with a date range the Executive KPI shows MRR at the end of the range. Over all users it ends at $8,138.50, as the KPI always did.
- The "Filters are on; the numbers below cover the full dataset" notice on the Executive tab only shows when the data has no cubes.
- The night-time rule panel on the Fraud tab keeps the whole-dataset share, like the rule counts beside it; free-to-paid conversion now says which filters it ignores.
- The dashboard bundle grows from 1.9 MB to 2.4 MB (585 KB gzipped).

## 2026-12-19: dashboard polish

### Changed
- Phones: the filter bar only stays pinned from 768 px up (on a phone it took a quarter of the screen), and the hour heatmap on the Fraud tab drops its cell labels below 768 px, where 24 labels overlapped.
- Fraud rules: rules that flag no users are listed under the table with their thresholds instead of as empty rows. Rule names now state the thresholds from `05_fraud_risk.py`.
- Health scorecard: each row shows its thresholds (e.g. "Healthy ≥ 20%, at risk < 0%"); the tooltip explains that Watch lies between them.
- The Executive MRR chart is taller (330 px) so it fills its card next to the taller scorecard instead of leaving a gap.
- The entry image is retaken from the live dashboard with these changes; it is now 1600 × 1150 (was 1600 × 1040) so the footer still fits.

### Added
- Links under the dashboard title: back to the gallery entry, to `findings.md` and to the source on GitHub.

## 2026-12-19: royalty leakage

### Added
- A "Royalty leakage on the top tracks" card on the May 2026 Fraud tab: the 15 most-played tracks split into plays from fraud-flagged accounts and from other users, with each track's flagged share. A line under it compares the top 20 tracks (76.5% flagged) with all plays (70.2%). It counts plays, because the data has no royalty rate.
- `src/lib/leakage.ts` with unit and property tests, and App tests for the card. The spec gains a section on the card.

### Changed
- The entry image `public/entries/2026-05-music-streaming.webp` is retaken from the live dashboard: it now shows the "Fraud-flagged users" switch and the findings with figures for users without a flag. Alt text mentions the switch.

## 2026-12-19: findings without flagged users

### Added
- `analysis/findings.md`: a section "Users without a fraud flag" comparing all users with the 479 unflagged ones (MRR, revenue, skip and discovery rates, night sessions, cancellations, upgrades), and what holds or changes.

### Changed
- The finding on early listening and churn: the pattern holds without fraud-flagged users (32.4% to 60.9% from low to high), so they do not cause it. The dashboard note on that chart says so.
- The content headline: only 34 of the 2,893 plays of "Always Be My Baby" come from users without a flag, and flagged accounts make up 76.5% of top-20 track plays. Without them the top track is "It Wasn't Me". The Top 20 tracks tooltip points to the switch.
- The pre-churn finding, the recommendations and the churn sizing add the figures without flagged users; next steps drop the two analyses now done.

### Fixed
- Sessions starting 3:00–5:59 AM are 31% of all sessions (69,931 of 224,078), not 30%.

## 2026-12-19: non-fraud view

### Added
- A "Fraud-flagged users: Include / Exclude" switch in the May 2026 dashboard's filter bar. With Exclude, every tab except Fraud shows the 479 users without a fraud flag (current MRR $4,107 instead of $8,139); the Fraud tab always shows all users. A banner says how many users remain and that the written findings describe all users. The setting is kept in the URL as `?users=genuine`.
- `analysis/scripts/scope.py`: scripts `00`–`04` read tables through it; with `EXCLUDE_FRAUD=1` it drops flagged users' rows and writes to `analysis/outputs/non_fraud/`.
- `build-data.mjs` stores those datasets under `non_fraud` in `data.json` (user ID columns dropped, fraud fields of `headline_numbers` left out). The data file grows from about 112 KB to 207 KB gzipped.
- Spec `docs/specs/2026-05-non-fraud-view.md`; tests for the URL parameter, the data merge, the committed data and the switch.

### Changed
- The Executive "Fraud-flagged users" KPI reads `fraud_impact`, which always covers all users.

## 2026-12-19: dashboard copy

### Changed
- `analysis/findings.md` rewritten in plain English, without emoji or consultant phrasing. "Half the platform is bots" is now "Half the users are flagged as fraud"; speculation is marked as such ("the data does not say why", "has not been checked without them").
- Each tab headline (the first sentence of its findings section) now states a finding instead of a statistic, e.g. paid listeners use the service about twice as much as Free ones; the most-played tracks come from few listeners.
- Recommendations: report numbers with and without fraud-flagged users; test a retention offer against the real cost of cancellations; aim upgrade offers at heavy Free listeners in the UK and Japan.
- Card titles and tooltips describe what each chart shows, with one grounded reading: "Monthly churn leaderboard" is "Cancellations by month" (sorted by month), "3–6 AM heuristic" is "Night-time rule", "Pre-churn leading indicator" is "Listening before a cancellation", "MRR at risk" is "MRR from flagged users". The tooltip button is "About this chart".
- KPI tiles show MRR in whole dollars and listening hours rounded.
- The entry image `public/entries/2026-05-music-streaming.webp` is retaken from the live dashboard so it shows the new copy; alt text updated.

### Fixed
- The cost of cancellations was given as "~$200/month" in one place and "~$50" in another; in 2024 it was about $60 of MRR a month (about 15 cancellations).

## 2026-12-19: dashboard numbers

### Fixed
- Findings and tab headlines no longer contradict the cards: 97.5% (not "95–99%") of sessions from 3:00 to 5:59 AM are fraud-flagged; Premium churn is 64% (not 67%) of the $2,433 lost; MRR is "about $8,140" in the headline, and the MRR chart explains the $5 gap between the running total ($8,143.50) and current subscriptions ($8,138.50).
- "Family … higher price point per head" corrected: Family costs more per account ($14.99 vs $9.99) and less per listener.
- "ARPU" renamed: the overall figure is session revenue per user (2021–2024); the per-tier figure is revenue per listener in that tier. Tables say that listeners who changed tier count in each tier (which is why tiers add up to more than 961 users).
- The 3–6 AM rule now states its recall (31 of 482 fraud-flagged users), not only its 100% precision.
- Cohort retention: windows a cohort has not reached are blank instead of 0 (2023Q1 at 730 days).
- Horizontal bar charts no longer cut off the last axis label.
- Tables and number panels that ignore an active filter now say "Not filtered by …", like the charts.
- Track titles get their apostrophes back ("I'd Rather Go Blind").

### Changed
- "Cumulative MRR" renamed to MRR; the duplicate cohort chart on User Segments removed (it stays on Revenue).

## 2026-12-19: live dashboard

### Added
- `scripts/build-dashboards.mjs`: `npm run build` now also builds every dashboard with committed data into `dist/<id>/dashboard/`.
- `links.dashboard` on entries (must be `/<id>/dashboard/`); the entry page shows an "Open the dashboard" button and its image links there.
- ADR 0004; tests for the dashboard path rule, the button, and committed data without user IDs.

### Changed
- The May 2026 dashboard's `src/generated/data.json` is committed (aggregates only); `build-data.mjs` drops user ID columns such as `creator_user_id`, and the dashboard has `npm run build:published`, which skips the data step.
- ADR 0003 marked as partly superseded by 0004; BRIEF, README, roadmap and spec updated.

## 2026-12-19: Workers Builds

### Changed
- Cloudflare Workers Builds is connected to this repo: pushes to `main` run `npm run build` and `npx wrangler deploy`; other branches get preview builds. README and roadmap no longer describe manual deploys.
- README notes that builds need the Cloudflare GitHub App to have access to this repo; the first push after connecting started no build until the repo was added there.

## 2026-12-19: go live

### Added
- `wrangler.jsonc` routes `datadna.vvizh.com` as a custom domain; the site was deployed with `npx wrangler deploy` and is live.

### Changed
- README and roadmap: how to deploy by hand until Workers Builds is connected.
- Commit history rewritten to remove `Co-Authored-By` trailers, so the repo lists only its owner as contributor. File contents are unchanged.

## 2026-12-19: May 2026 dashboard and first entry

### Added
- First gallery entry: May 2026 music streaming, `practice`, with the dashboard's Executive tab as its image (`public/entries/2026-05-music-streaming.webp`, 1600×1040, 110 KB).
- ADR 0003: challenge dashboards use the gallery's stack.

### Changed
- `challenges/2026-05-music-streaming/dashboard/` rebuilt in Vite + React + TypeScript + Tailwind 4 with ECharts from npm: all six tabs, filter bar with chips, hash-synced tabs, empty and error states per chart, "why this matters" notes, narratives from `findings.md`. The finished vanilla logic was ported to TypeScript; the old JS, `template.html` and the planned Python build were removed. 208 tests.
- Its data comes from `scripts/build-data.mjs`, which writes the git-ignored `src/generated/data.json`; per-user outputs reach the app only as aggregates.
- `.gitignore`: dashboards' `src/generated/`.

### Fixed
- Filter menus close on Escape even when focus is on a checkbox inside them.

## 2026-12-19: May 2026 work

### Added
- `challenges/2026-05-music-streaming/`: `BRIEF.md` (the brief in my own words, with the challenge link and how to reproduce), `analysis/findings.md`, six pandas scripts and `requirements.txt`, and the unfinished dashboard (`src/`, tests, spec). Copied from a local folder; the CSVs, the original brief and data dictionary, and the script outputs were left out.

### Changed
- `analysis/outputs/` in challenge folders is ignored by git; the no-dataset test skips `data/`, `outputs/` and `node_modules/`.
- Vitest runs only `src/` tests, so a challenge's own project does not run with the site's.

## 2026-12-19: initial commit

### Added
- Home page with a card per entry (newest first) and an entry page at `/<id>/` with question, finding, image, tools and links.
- `Entry` type and `validateEntry`: id and month format, length limits, "synthetic" in alt text, `entry` needs a post or DataDNA link, scores only on submitted entries with a DataDNA link.
- Tests: content rules on real entries, image files exist, no dataset files in the repo, property tests for validation and sorting, page tests.
- GitHub Actions CI (test and build), `wrangler.jsonc` for Workers Builds, `.gitignore` for challenge data.
- Docs: README, spec, ADR 0001–0002, roadmap.
