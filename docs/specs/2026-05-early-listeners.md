# Spec: May 2026, do heavy early listeners really leave?

- Status: Implemented (2026-12-20)
- Applies to: `challenges/2026-05-music-streaming/analysis/`, `dashboard/`
- Builds on: [filters](2026-05-filters.md) (the `early_churn` cube)

## Goal

The findings said users with the most sessions in their first 90 days cancelled most often (62.6% against 38.6%) and asked why (next step 3). Find out, correct the findings, and show it on the dashboard.

## Analysis

`analysis/scripts/08_early_listeners.py` (for all users and, with `EXCLUDE_FRAUD=1`, without flagged users, each in its own quartiles) measures, per quartile of first-90-day sessions:

| Measure | Rule |
| --- | --- |
| Any churn event | at least one `churn` event (what 02 counted) |
| Paid cancellation | a churn event from Premium or Family |
| Came back | an upgrade after the user's last paid cancellation |
| Paying now | current tier in `dim_user` is Premium or Family |
| Stopped listening | no session in the last 90 days of data |

It also checks time since signup (churn within 365 days, for users with 365 days of data) and signup year, and writes `early_listeners.csv` and `early_listeners.json`.

### Result

- Heavy early listeners have the most churn events but do not leave: 90.3% pay now (44.9% in the lightest group), 66 of 70 paid cancellers upgraded again, none stopped listening (5 in the lightest group).
- The gap comes from what a churn event is: 421 of 635 are Free-to-Free with no MRR, 444 of 453 users with one kept listening, and the most common next event is an upgrade. Heavy listeners almost all reach a paid tier, so they have more to cancel and more tier changes.
- Not time since signup (365-day window: 34.5% to 65.8%), not signup year (holds within each year), not signup tier, not fraud flags (without them: all 33 heavy paid cancellers came back, 94.5% pay now).

## Dashboard

- `early_churn` cube in `06_filter_cubes.py` gains `paid_cancel`, `came_back`, `paying` and `stopped` per cell, checked against `early_listeners.csv` for both populations (121 checks in all).
- `churnByEngagement` returns `paid_cancel_rate`, `paid_cancel_count`, `came_back_count`, `paying_now_rate` and `stopped_count` when the cube has them.
- Segments tab, "Churn by early engagement": grouped bars (any churn event, paid cancellation, paying now) with a tooltip that adds paid cancellers who came back; the note names the heaviest group's result. Data without the new measures keeps the single churn-rate bar.

## Findings changes

- The "Early listening and churn" table gains paid cancellations, came back, paying now and stopped listening, and the text says early heavy listening is a good sign.
- The "what holds for both" line and next step 3 are rewritten: measure churn as paid cancellations without a later upgrade, or users who stop listening.

## Tests

- Views: counts per quartile for all users and without flagged users; countries add up.
- App: the card's note.

## Done when

- The findings answer next step 3, and the card is live.
