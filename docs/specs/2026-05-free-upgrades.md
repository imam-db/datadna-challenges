# Spec: May 2026, what separates Free listeners who upgrade

- Status: Implemented (2026-12-20)
- Applies to: `challenges/2026-05-music-streaming/analysis/`, `dashboard/`
- Builds on: [filters](2026-05-filters.md) (cubes), [early listeners](2026-05-early-listeners.md)

## Goal

Findings next step 1: find what separates heavy Free listeners who upgrade from those who do not. Recommendation 3 rested on "heavy Free listeners upgrade 74.7% of the time against 49.6% for light ones".

## Why the old figure does not answer it

It took users whose **current** tier is Free, so every one of its 174 "upgraders" had since dropped back to Free, and it counted all their sessions, including those on a paid tier (30% of upgraders' sessions, 14% of non-upgraders'). Heavy listening partly measured time already spent paying.

## Analysis

`analysis/scripts/10_free_upgrades.py` (all users, and without flagged users) uses the 726 users who signed up on Free and only their sessions before their first upgrade (all labelled Free):

- **Free months:** each 30-day block after the first, until the first upgrade or the end of data; outcome = upgraded in that block; predictor = sessions in the previous full block, in buckets 0, 1–2, 3–5, 6–15, 16+. The previous block is used because the upgrade block is cut short. Upgrades are split into user-driven and reconciliation.
- **Listening traits** of the previous block in thirds: skip rate, session length, discovery, genres, active days.
- **Cohort:** Free signups with a year of data, by sessions in their first 30 days: upgraded within a year and median days to upgrade; and by country.
- The old figure with only Free-tier sessions counted (67.9% against 51.9%).

### Result

| Sessions on Free, previous 30 days | 0 | 1–2 | 3–5 | 6–15 | 16+ |
| --- | --- | --- | --- | --- | --- |
| Upgraded in the next 30 days | 5.7% | 8.9% | 12.6% | 14.1% | 15.1% |
| Without flagged users | 5.4% | 9.7% | 13.5% | 15.3% | 18.3% |

- Recent amount of listening separates them, for user-driven and reconciliation upgrades alike.
- How they listen (skips, length, discovery) does not; who they are (country, age, device, gender) hardly does.
- 87% of Free signups upgrade in the end (median 138 days); first-30-day listening changes the one-year rate only from 74% to 81%. Recent listening tells when, not whether.

## Dashboard

- Cube `free_months` in `06_filter_cubes.py`: segment × bucket with months, upgrades and reconciliation upgrades; checked against `free_upgrades.csv` for both populations (161 checks in all).
- `freeMonths` in `src/lib/views.ts`.
- Segments tab: "Upgrades from Free by last month's listening" replaces the "Free-to-paid conversion" panel when the cube is there (stacked bars, user-driven and reconciliation; follows country, tier and the fraud switch; note compares 16+ with none). Older data keeps the panel.
- The Opportunities upgrade lever is unchanged: it still uses `free_conv` and the old split. Rebuilding it is findings next step 1.

## Findings changes

- Recommendation 3, the "Free listeners who upgrade" section (was "Heavy Free listeners upgrade more"), the with/without table and the "holds for both" line use the new measure; the opportunity sizes say the upgrade lever rests on the old one; next step 1 is to rebuild that lever.

## Tests

- Views: bucket counts for all users, rates without flagged users, countries add up, dates do not change it.
- App: the card's note; chart count 31.
