# Spec: May 2026 dashboard, opportunity sizing

- Status: Implemented (2026-12-19)
- Applies to: `challenges/2026-05-music-streaming/dashboard/`
- Builds on: [filters](2026-05-filters.md) (cubes), [non-fraud view](2026-05-non-fraud-view.md)

## Goal

The findings end with rough sizes for each recommendation, in prose. A reader should be able to see those sizes side by side, change the assumptions, and see how they hold for a market, a tier or users without a fraud flag. Everything stays at this dataset's size (961 users, $8,139 MRR), not scaled to a real service.

## Design

A seventh tab, **Opportunities**, between User Segments and Fraud & Risk. Its headline is the first bullet of the findings section "Rough sizes of the opportunities". This changes the six tabs of the original requirements (`dashboard/spec/requirements.md`, requirement on tab order).

Four levers, each a card with its assumption (a slider where it makes sense), the baseline it starts from, and the result in MRR per month and as a share of the period-end MRR:

| Lever | Baseline (from the data) | Assumption | Result |
|---|---|---|---|
| Keep cancelling subscribers | MRR lost to cancellations per month over the 12 months to the end month (`mrr_month`) | share of cancellations saved, 0–50%, default 25% | MRR kept after a year: 12 × saved share × monthly loss. Assumes saved users stay for the rest of the year. Since 2026-12-20 the loss counts only paid cancellations not followed by an upgrade ([cancellation cost](2026-05-cancellation-cost.md)). |
| Upgrade light Free listeners | light Free listeners and their upgrade rate (`free_conversion`) | target upgrade rate, from the current rate to 90%, default 60% | extra paying users × average MRR per paying user at the end month |
| Raise paid share in the weakest markets | the two markets with the lowest share of paying users at the end month (`mrr_level`, `users`) | extra points of paid share, 0–15, default 5 | extra paying users × average MRR per paying user |
| Fraud-flagged accounts | MRR from flagged users at the end month | none | MRR that goes if flagged accounts are removed: a downside, not a gain |

A summary bar chart puts the three gains side by side, in MRR per month, with their total under it. The fraud downside ($4,032 against about $600 of gains with the defaults) would turn the gains into slivers on the same axis, so the note under the chart states it and how many times the gains it is. When a country or tier filter is on, the upgrade bar follows it like the others (since 2026-12-19, through the `free_conv` cube; see the filters spec). Data without that cube falls back to labelling the bar "all markets" and leaving it out of the total.

## Filters

- Country, tier and the fraud switch narrow the users of the retention, market and fraud levers, and the average MRR per paying user. The date range sets the end month and the 12-month window.
- The upgrade lever reads the `free_conv` cube, so it follows country, tier and the fraud switch; each extra upgrade is valued at the average MRR of a paying user in the selected markets, all tiers. Without the cube it reads `free_conversion` and follows the fraud switch only.
- With the fraud switch on Exclude, the fraud card shows that flagged users are excluded and that the figure is from all users.
- The slider values are not kept in the URL; they are what-if inputs, not a view to share.

## Code

- `src/lib/opportunities.ts`: pure functions `retentionLever`, `upgradeLever`, `marketLever`, `fraudLever` returning baseline and result for an assumption. They read the cubes through `views.ts`/`cubes.ts` and return null without cubes.
- `src/tabs/OpportunitiesTab.tsx`, tab id `opportunities` in `router.ts`.
- `scripts/findings-parser.mjs` maps the section "Rough sizes of the opportunities" to the tab.

## Tests

- With no filter, the levers reproduce the findings: about $60 of MRR lost a month in 2024, about 24 extra paying users and about $300 of MRR for light Free listeners at 60%, about $12 of MRR per point of paid share in the UK and Japan, $4,032 of flagged MRR.
- Results are 0 at a 0 assumption and grow with the assumption (property test).
- The tab renders, its sliders change the result, and the upgrade card notes that it ignores country and tier.

## Done when

The tab is live, its numbers match the findings with no filter, and tests and CI pass.

## Changes

- 2026-12-20: the retention lever counts only paid cancellations that did not come back ([cancellation cost](2026-05-cancellation-cost.md)); the upgrade lever uses monthly upgrade rates by Free stretch ([upgrade lever](2026-05-upgrade-lever.md)).
