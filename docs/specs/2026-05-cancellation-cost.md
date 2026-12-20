# Spec: May 2026, what cancellations really cost

- Status: Implemented (2026-12-20)
- Applies to: `challenges/2026-05-music-streaming/analysis/`, `dashboard/`
- Builds on: [early listeners](2026-05-early-listeners.md), [opportunities](2026-05-opportunities.md)

## Goal

Recommendation 2 sized a retention offer against "about 15 cancellations a month, costing about $60 of MRR", and the Opportunities tab valued saving a quarter of cancellations at about $180 after a year. The early-listener analysis showed most churn events are not exits. Recount the cost.

## Analysis

`analysis/scripts/09_cancellation_cost.py` (all users, and without flagged users) matches every churn event to the user's next upgrade and writes, by month, churn events, paid cancellations (from Premium or Family), how many came back, the MRR cancelled and the MRR that did not come back, plus a 2024 summary.

### Result (2024)

| | All users | Without flagged users |
| --- | --- | --- |
| Churn events a month | 14.8 | 5.0 |
| Paid cancellations | 63 (5.25 a month) | 15 (1.25 a month) |
| MRR cancelled a month | $60.36 | $13.74 |
| Came back (upgraded again) | 50, median 62 days | 10, median 52 days |
| MRR a month that did not come back | $12.91 | $5.00 |
| Subscription revenue missed per paid cancellation | $35 | $33 |

The $60 was right as MRR cancelled (Free churn events carry no MRR), but the count included Free-to-Free events, and most paid cancellations are pauses. Cancellations late in 2024 had less time to return, so the "did not come back" figure leans high.

## Dashboard

- `mrr_month` cube gains `pcs` (paid cancellations), `back` and `not_back` (MRR), checked against `cancellation_cost.csv` for both populations (131 checks in all).
- Revenue tab, "Cancellations by month": columns Month, Paid, Back, MRR lost, Not back, and a summary line over the 12 months. Data without the new measures keeps the old columns.
- Opportunities tab, "Keep cancelling subscribers": the lever counts only paid cancellations that did not come back (12 × saved share × MRR not back a month): about $39 at 25%, down from about $180. The card shows paid cancellations, MRR cancelled, how many came back and the MRR that did not. Older data keeps the old formula.

## Findings changes

- Recommendation 2, the Churn section, the with/without table, the opportunity sizes and next step 3 use the new figures.

## Tests

- Opportunities: the 2024 lever for all users and without flagged users.
- Existing view, App and smoke tests unchanged and passing.
