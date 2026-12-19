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

Stay as they are, with their "Not filtered by" note: top artists and tracks, algorithmic vs other tracks, playlists, genre over-index, release year, fraud behaviour comparison, royalty leakage, revenue from flagged users, fraud rules, data quality.

The banner "Filters are on; the numbers below cover the full dataset" on the Executive tab goes, since its numbers now follow the filters.

## Follow-ups (2026-12-19)

- **URL.** Filters are kept as `country`, `tier`, `from` and `to` in the query string, beside `users=genuine`, and read on load. Unknown countries and tiers, malformed months and a `from` after `to` are dropped.
- **Headline label.** The tab headlines come from `findings.md` and describe all users and months. When filters are on or flagged users are excluded, a line under the headline says so.
- **Small groups.** Below 50 selected users (`SMALL_GROUP` in `TabShell.tsx`), a warning says the rates are rough; at 0 it says no users match.
- **Comparison.** With filters on, each Executive KPI shows its value without country, tier and month filters, for the same users.

## User-history cubes (added 2026-12-19)

Four more cards now follow country and tier: free-to-paid conversion and churn by early engagement (Segments), listening before a cancellation (Listening), tier migration (Segments), and with them the upgrade lever on the Opportunities tab. `06_filter_cubes.py` writes four cubes keyed by segment:

| Cube | Extra keys | Sums |
| --- | --- | --- |
| `free_conv` | `h`, `hg`: heavy Free listener (1/0) | users, upgraded |
| `early_churn` | `e`, `eg`: first-90-day session quartile (0-3) | users, sessions, seconds, churned |
| `pre_churn` | `w`: `0_90`, `90_180` days before a cancellation, `stay` / `stay_g` (users who never cancelled, last 90 days) | sessions, users, seconds, skips, revenue |
| `migration` | `fr`, `to`: from and to tier | events |

- **Thresholds stay with the population.** The heavy-listener threshold (top quarter of Free listeners by sessions: 97 for all users, 60 without flagged users) and the engagement quartiles are set on the population the view shows, not on the selection. Each user carries both bucket keys (`h` and `hg`, `e` and `eg`; -1 when not in the population without flags), so a filter only adds up users and never moves a threshold. Recomputing a quartile inside a filter would need per-user rows, which stay out of the data (ADR 0005).
- **No date range.** These are about each user's whole history, so they ignore the month filter and say so.
- **Pre-churn "stayed" window.** Users who never cancelled are measured over the last 90 days of their population's data (`stay` for all users, `stay_g` without flags), as in `01_revenue_subscription.py`. A selection without cancellations shows no chart.
- **Empty selections.** A tier filter without Free (Premium, Family) has no Free listeners: the conversion card and the upgrade lever say so instead of showing 0%.
- **Upgrade lever.** It uses the selection's light Free listeners and values each extra upgrade at the average MRR of a paying user in the selected markets, all tiers (a Free-only selection has no paying users). It is no longer labelled "all markets" or left out of the total. Data files without the cube keep the old behaviour.
- **Checks.** The script checks each cube with no filter against `free_conversion.json`, `churn_by_engagement.csv`, `pre_churn_behavior.json` and `tier_migration_matrix.csv`, for all users and for the non-fraud outputs (70 checks in all). Unit tests check the same in the app, that countries add up to the whole, that a filter keeps the threshold, and that the date range is ignored.

## Tests

- Cube totals with no filter equal the existing headline numbers (sessions, revenue, current MRR, users) and the existing tables (MRR decomposition per month, revenue by tier, hourly sessions).
- Summing and rates: property tests that splitting cells and summing gives the same result; a filter with no matching cells gives empty results, not NaN.
- App: picking France changes the Executive MRR KPI and the hourly chart, and the cards that stay unfiltered still show their note.
- Committed data: cubes have no `user_id` and no keys finer than a quarter.

## Done when

All the cards listed above change with the filters on the live dashboard, totals match the unfiltered numbers, and tests and CI pass.
