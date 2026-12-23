# Decision first, linked charts, one meaning per colour: May, November and December

- Date: 2026-12-23
- Status: Done
- Follows: [the October change](2026-10-sunrise-coffee.md#2026-12-23-the-decision-first-linked-charts-one-meaning-per-colour), [ADR 0010](../adr/0010-one-meaning-per-chart-colour.md)

## Goal

The October dashboard opens with what to do and what it is worth, its charts of stores answer each other, and a colour means one thing. The other three opened with six KPIs, their charts of the same countries or stores were strangers to each other, and green, amber and red were spent on lines and bars that nobody judged. They now follow October.

## 1. The decision first

The first tab opens with the first recommendation as a headline, its most important number on the right, and the next recommendations with one number each, where it comes from and a link to the evidence. Recommendations without a place there are named in the last line. Four KPIs follow, then the main chart with the findings beside it. The full texts stay folded below.

| Dashboard | Decision | Number beside it | Next |
| --- | --- | --- | --- |
| December | Keep the reset, test the rota in the contact centre | About 287 fewer store resignations a year (95% CI 192 to 383) | Career step (30% of store resignations), referrals (20.7% against 53.7%), under-25s outside stores (52.4% against 39.2%) |
| November | Find the UK's own cause for slow waits | 1.99× its 2019 wait in 2024 | Burnout as a warning (r = 0.73), emergency flow (10.8 points short), the fast recoverers (4% to 12% above 2019) |
| May | Report every number with and without flagged users | $4,032 of MRR a month from flagged users | Retention offer ($39 a month kept), upgrade offers ($526 a month) |

- The numbers are read from the data, not typed. No money is given where the data has none (December and November have no costs).
- An assumption behind a number is stated next to it (May: a quarter of the cancellations saved; the whole gap closed).
- May: the decision is about all users and all months, so it does not follow the filters, and says so when a filter is on. The health scorecard stays, under the chart.

## 2. Linked charts

Pointing at a mark, or at its name on the axis, marks the same thing in the other charts of the tab.

| Dashboard | What is linked | Selecting it |
| --- | --- | --- |
| November | Countries: excess deaths, intensive care, waits, tax-funded systems, vacancies against recovery, EU spending, regions per country | Opens the country's page (`#countries/<name>`); on a touch screen the first tap offers the link. Names in tables are links |
| December | Stores: change per store, before against change, eNPS against turnover | Nothing: there is no page for a store. A store has about 29 colleagues, so one or two leavers move its rate by several points |
| May | Artists: the most-played tracks and the highest-earning artists | Nothing. Countries already work this way: selecting one filters the whole dashboard |

December's chart of turnover before against change moves out of "More detail", next to the list of stores it is linked with. In November the chart of tax-funded systems moves next to the waits per country for the same reason.

`lib/linked.ts` is the same file in the three dashboards.

## 3. One meaning per colour

ADR 0010 as written. Details it leaves open:

- Before and after: grey, then blue. Where the chart also has two groups, the hue is the group and the dark shade is before.
- More than four lines without an order (WHO regions, the Nordic countries and Germany): blue, purple, white and grey, then the same again dashed.
- The pandemic phases and the reset are shaded in neutral grey, not red and amber.
- May's Fraud tab keeps red for flagged accounts: the finding judges them. Heatmaps run from dark to pale blue (retention), grey to blue around the average (genre by country) or dark to red (flagged share).

## Tests

- Unit, November and December: every view is free of amber, and of red and green unless it is on the list of judged charts; purple only in charts of unordered categories. May builds its options inside the tabs, so its test reads the source.
- Unit: every mark names a real country or store, and points at a drawn mark.
- Smoke: in each dashboard, pointing at a name marks it in another chart; in November selecting it opens the country.

## Done when

All unit and smoke tests pass on CI and against the live site, no label is cut at 390 and 1280 px, and the gallery images show the new first tabs.
