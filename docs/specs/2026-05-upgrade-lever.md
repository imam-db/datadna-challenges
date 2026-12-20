# Spec: May 2026, the upgrade lever on monthly rates

- Status: Implemented (2026-12-20)
- Applies to: `challenges/2026-05-music-streaming/analysis/`, `dashboard/`
- Builds on: [Free upgrades](2026-05-free-upgrades.md), [opportunities](2026-05-opportunities.md)

## Goal

The Opportunities upgrade lever ("lift light Free listeners from 49.6% to 60%: about $300") used the current-Free heavy/light split that [Free upgrades](2026-05-free-upgrades.md) showed to be misleading. Rebuild it on monthly upgrade rates.

## Design

- **Who:** users on Free now (`dim_user`), split by sessions in the last 30 days of data: light 0–5, heavy 6+.
- **Rates:** per 30-day block on Free, from every Free stretch (from an event that sets Free, until the next that sets a paid tier), by sessions in the block before (light or heavy). Rates differ by stretch, so they are kept apart: *first* (from signup: 9.05% light, 14.52% heavy a month) and *later* (after a downgrade or cancellation: 4.61% and 7.88%). Each user on Free now is in the stretch they are in now.
- **Assumption:** the share of the gap between light and heavy rates that light listeners close, 0–100%, default 100%.
- **Result:** extra paying users after 12 months, per stretch `n_light × ((1 − rate)^12 − (1 − target)^12)`, valued at the average MRR of a paying user in the selected markets, assuming they stay. At 100%: 42.0 users (13.62 first + 28.38 later), about $526 a month; without flagged users 26.07, about $327.
- **Caveats** (in the card and findings): most would upgrade later anyway, so this brings upgrades forward; it assumes more listening causes upgrades rather than sharing a cause with them.

## Data and checks

- `10_free_upgrades.py` builds the stretches, rates, pool and the lever (`free_upgrades.json` → `lever`).
- Cube `free_lever` in `06_filter_cubes.py`: segment × stretch (`k`) × heavy (`hv`) with `months`, `ups` and `now`; checked against the script for both populations (185 checks in all).

## Dashboard

- `upgradeLever` uses the monthly lever when the cube is there (`monthly: true`), otherwise the old one. Rates follow the selected markets over the whole history (all tiers); the pool follows country and tier; the value uses the markets' average paid MRR.
- Opportunities card: light Free listeners now, their monthly rate and the heavy rate for the same mix, average MRR; slider "Gap to heavy listeners closed"; result with the users after a year.

## Findings changes

- The opportunity sizes and "More upgrades from Free" use the new lever; next step 1 asks whether more listening causes upgrades.

## Tests

- Opportunities: $526 and 42 users for all users, 26.07 users without flagged users, zero at 0%, monotone and non-negative over filters, France below the whole.
- App: the levers chart shows +$52x for the upgrade lever.
