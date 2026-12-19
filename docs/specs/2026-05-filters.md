# Spec: May 2026 dashboard filters that change the numbers

- Status: Implemented (2026-12-19)
- Applies to: `challenges/2026-05-music-streaming/` (analysis and dashboard)
- Decision: [ADR 0005](../adr/0005-filters-select-users-and-read-cubes.md)

## Goal

When a reader picks a country, a tier or a range of months, the cards should show the numbers for that selection, not the whole dataset with some rows hidden. Cards that cannot follow a filter keep saying so.

## Meaning of the filters

| Control | Selects | Notes |
|---|---|---|
| Country | users by home country | sessions while roaming still count for the home country |
| Tier | users by current tier | "users now on Premium" |
| Fraud-flagged users | flagged or other users | Fraud tab always shows both |
| Date range | sessions and subscription events by month | user-level cards ignore it |

## Data: cubes

`analysis/scripts/06_filter_cubes.py` reads `data/` and `analysis/outputs/ltv_per_user.csv` and writes `analysis/outputs/cubes.json`. A segment is `country|tier|flagged` (flagged is 0 or 1). Every cube is a list of rows with the segment fields `c`, `t`, `f` and its own keys and sums:

| Cube | Keys | Sums | Used by |
|---|---|---|---|
| `sessions_month` | month | sessions, seconds, skips, discoveries, revenue | KPIs, monthly trend, scorecard, revenue share by country |
| `sessions_tier` | session tier | sessions, seconds, skips, discoveries, revenue, listeners | revenue by tier, engagement by tier |
| `sessions_hour` | hour | sessions, seconds, skips | sessions by hour, fraud share by hour |
| `sessions_weekday` | weekday | sessions, seconds, skips | sessions by weekday |
| `sessions_genre` | genre | plays, seconds, skips, discoveries, revenue, listeners | genre performance, skip by genre |
| `sessions_device` | device type | sessions | device fraud risk |
| `mrr_month` | month | signup, upgrade, downgrade, churn, retention (MRR change), churn events | MRR changes, cancellations |
| `mrr_level` | month | MRR at month end (each user's MRR after their last event so far), paying users | MRR KPI and line, MRR by country, MRR growth |
| `users` | age group | users, listeners, sessions, tenure months, session revenue, subscription revenue | LTV, tier mix, fraud rates, revenue per user |
| `cohorts` | signup quarter | cohort size, and for 30/90/180/365/730 days: users who reached the day, users still subscribed | cohort retention, scorecard retention |

`listeners` counts distinct users with at least one session in the cell, so it adds up across segments but not across months. Per-listener numbers therefore follow country, tier and the switch, but not the date range.

The script checks its totals against the other outputs (sessions, session revenue, users, all MRR changes, churn events, current MRR, hour 3 sessions, listeners per tier) and stops when one differs.

### Rules for the views

- Charts split by a filter dimension (MRR by country, revenue by tier, fraud share by country) ignore that one filter and highlight the selection, so a click does not hide the other bars.
- Tier mix charts compute shares over all tiers; the tier filter only hides tiers.
- The MRR line is MRR at month end from `mrr_level`. The changes in `mrr_month` add up to $5 more over all users, a gap in the source data that the old running total showed.
- MRR by country is by home country. 9 paying users ($109.91 of MRR) last subscribed from another country, so a few markets differ slightly from the old table, which used the country on the event.
- Cohort retention and lifetime value describe users, not months, and ignore the date range.
- The Fraud tab always counts flagged and other users. The night-time rule panel keeps the whole-dataset share, like the rule counts beside it.
- Without cubes in the data (older files, test fixtures) every card falls back to its fixed table and old filter behaviour.

`build-data.mjs` copies `cubes.json` into `data.json` as `cubes`. The app keeps the cells whose segment matches the filters (and, on the Fraud tab, both flagged values), sums them, and derives the rates.

## Cards

Follow country, tier and the switch, and the date range where marked (D):

- Executive: all four business KPIs (D), MRR chart (D), health scorecard (growth, engagement and content D; retention by signup quarter).
- Revenue: MRR decomposition (D), revenue by tier, MRR by country (D: MRR at the end of the range), cohort retention, cancellations by month (D).
- Listening: sessions by hour, by weekday, monthly trend (D), skip rate by genre, engagement by tier.
- Content: genre performance.
- Segments: tier mix by country, tier mix by age group, lifetime value comparison.
- Fraud: fraud share by country and by tier and by age group, device fraud risk, fraud share by hour.

Stay as they are, with their "Not filtered by" note: top artists and tracks, algorithmic vs other tracks, playlists, genre over-index, release year, pre-churn behaviour, free-to-paid conversion, churn by early engagement, tier migration, fraud behaviour comparison, royalty leakage, revenue from flagged users, fraud rules, data quality.

The banner "Filters are on; the numbers below cover the full dataset" on the Executive tab goes, since its numbers now follow the filters.

## Follow-ups (2026-12-19)

- **URL.** Filters are kept as `country`, `tier`, `from` and `to` in the query string, beside `users=genuine`, and read on load. Unknown countries and tiers, malformed months and a `from` after `to` are dropped.
- **Headline label.** The tab headlines come from `findings.md` and describe all users and months. When filters are on or flagged users are excluded, a line under the headline says so.
- **Small groups.** Below 50 selected users (`SMALL_GROUP` in `TabShell.tsx`), a warning says the rates are rough; at 0 it says no users match.
- **Comparison.** With filters on, each Executive KPI shows its value without country, tier and month filters, for the same users.

## Tests

- Cube totals with no filter equal the existing headline numbers (sessions, revenue, current MRR, users) and the existing tables (MRR decomposition per month, revenue by tier, hourly sessions).
- Summing and rates: property tests that splitting cells and summing gives the same result; a filter with no matching cells gives empty results, not NaN.
- App: picking France changes the Executive MRR KPI and the hourly chart, and the cards that stay unfiltered still show their note.
- Committed data: cubes have no `user_id` and no keys finer than a quarter.

## Done when

All the cards listed above change with the filters on the live dashboard, totals match the unfiltered numbers, and tests and CI pass.
