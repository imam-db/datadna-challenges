# Spec: May 2026, where the December upgrade peaks come from

- Status: Implemented (2026-12-20)
- Applies to: `challenges/2026-05-music-streaming/analysis/`, `dashboard/`
- Builds on: [filters](2026-05-filters.md) (cubes)

## Goal

The findings noted that December was the biggest upgrade month each year and left open whether that came from renewals or from campaigns (next step 2). Answer it from the data, correct the findings, and show it on the dashboard.

## Analysis

`analysis/scripts/07_december_upgrades.py` (runs for all users and, with `EXCLUDE_FRAUD=1`, without flagged users) splits upgrade events into three kinds:

| Kind | Rule |
| --- | --- |
| Last-day batch | stamped on the last day of the data (2024-12-31) |
| Reconciliation | trigger `reconciliation`, other days |
| User-driven | any other trigger: organic, ads, promotions, referrals, content launches |

It compares each December with the other months of its year (all upgrades, user-driven, ad- and promotion-triggered, upgrade MRR), checks renewals (retention events by calendar month), describes the batch (time stamps, triggers, MRR, whether it matches the user table, the users' last session tier) and writes the totals to `december_upgrades.json`.

### Result

- The December 2024 peak is a batch: 110 tier changes at 00:00 on 31 December 2024 (76 upgrades, 34 downgrades), 99% "reconciliation", each setting the user to the tier in `dim_user`. Net +$500 of MRR. Without it December 2024 had 38 upgrades (26.5 a month in the rest of 2024), 13 user-driven (14.9).
- December 2022 and 2023 are no real peak: user-driven upgrades are within a couple of the monthly average; December 2023's extra comes from reconciliation. Ad- and promotion-triggered upgrades are slightly higher (11 against 6–7) but too few to show a campaign. Retention events are not higher in December.
- The same holds without flagged users (batch: 26 upgrades, 12 downgrades).

## Dashboard

- Cube `upgrades_month` in `06_filter_cubes.py`: segment × month × kind (`batch`, `recon`, `user`), with events and upgrade MRR. Checked against `december_upgrades.json` and against the upgrade MRR in `mrr_month`.
- `upgradesByKind` and `upgradeBatch` in `src/lib/views.ts`.
- Revenue tab, full width: "Upgrades by month, by trigger", stacked monthly bars (user-driven, reconciliation, last-day batch), following every filter and the fraud switch. Its note names the batch and the month without it, or says the selected months leave it out. It has the "Table" switch like every chart.

## Findings changes

- The December bullet is replaced by the batch result and the earlier-Decembers result; the reconciliation bullet says how it grows over 2024 and how to read it.
- Next step 2 becomes: find what reconciliation corrects and which record holds the real tier; report MRR with and without the batch until then.

## Tests

- Views: no filter gives every upgrade (1,059) and the December 2024 split (13 / 25 / 76); without flagged users the batch is 26; countries add up; a 2023 range has no batch.
- App: the card's note for all months and for 2023; the chart count test now expects 30 cards.
- Smoke tests unchanged (they check every chart on every tab).

## Done when

- The findings answer next step 2, and the card is live.
