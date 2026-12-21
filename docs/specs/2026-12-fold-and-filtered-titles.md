# Folded detail and titles under filters

Status: done (2026-12-21). Applies to all three dashboards (folding) and May (titles under filters).

## Goal

1. A long tab should open on the charts its findings rest on, not on eight cards of equal weight.
2. In May, a title that states a finding should not mislead when the chart under it follows a filter.

## Design

### 1. More detail

- Tabs with more than five charts keep the cards their findings and recommendations rest on open and fold the rest under "More detail · N more", closed by default. One shared component, `src/components/MoreDetail.tsx` (identical in each dashboard), styled like the existing "Findings and recommendations in full" fold.
- Open cards per tab:

| Dashboard | Tab | Open | Folded |
| --- | --- | --- | --- |
| November | Pandemic shock | Excess deaths by country, acute care by phase, excess deaths by quarter | 5 |
| November | Electives | Each country's wait 2021 against 2019, average wait by year, UK against EU members | 5 |
| December | The reset | Stores against the other sites (difference in differences), change in each store, why store colleagues resigned | 4 |
| December | Losing people | Share leaving in the first year, first-year resignations by source, turnover by age band | 4 |
| May | Fraud & Risk | How flagged accounts listen, share by country, device, royalty leakage on tracks and artists | 7 (hour, tier, age, revenue from flagged users, night-time rule, fraud rules, data quality) |
| May | User Segments | Lifetime value, upgrades by last month's listening, heavy Free listeners, churn by early engagement | 3 (tier mix by country and age, tier migration) |

- A tall card (two rows) goes first in its grid so the two-column layout has no gap.
- Charts inside the fold size themselves when it opens (the chart wrapper watches its own width).

### 2. May titles under filters

- 22 May cards have a title that states a finding about all users and all months; they carry `headline`.
- When such a card's chart follows a narrower selection (an active filter it supports, or the "Exclude fraud-flagged users" switch outside the Fraud tab), it shows one line under the title: "Title: all users, all months; the chart follows your selection".
- Cards the filters do not reach keep their "Not filtered by …" note instead: their title still holds.
- Titles that change with the filters were considered: each of the 22 would need its own rule and its own tests, and some findings (Japan and Sweden highest) have no meaning inside one country. Rejected for now.

## Tests

- November and December: on each folded tab, three cards outside the fold, "More detail · N more" closed, a named folded card inside.
- May: the two folds; the title line appears with a country filter and with the fraud switch on a non-Fraud tab, and not without filters or on the Fraud tab.
- Smoke tests unchanged; checked in the browser that a folded chart draws at full width when opened.

## Done when

- The six tabs open on their main cards with the rest folded.
- The May title line shows only when a finding title sits over a filtered chart.
- Tests pass in all three dashboards; gallery images unchanged (summary and executive tabs are not folded).
