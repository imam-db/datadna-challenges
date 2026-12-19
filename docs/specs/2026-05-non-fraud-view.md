# Spec: May 2026 dashboard without fraud-flagged users

- Status: Implemented (2026-12-19)
- Applies to: `challenges/2026-05-music-streaming/` (analysis scripts and dashboard)
- Builds on: ADR 0003 (React dashboard), ADR 0004 (published dashboards and committed aggregates)

## Goal

Half the users (482 of 961) carry a fraud flag, and they account for half of MRR and two thirds of session revenue. Every chart outside the Fraud tab mixes them in, so a reader cannot tell which patterns belong to genuine listeners. The findings already recommend reporting every number with and without flagged users; the dashboard should let a reader do that.

## Design

### Analysis

- `analysis/scripts/scope.py` holds the output folder and a `read_csv` wrapper. With `EXCLUDE_FRAUD=1` set, the wrapper drops every row whose `user_id` belongs to a fraud-flagged user (from `dim_user.is_fraud_cluster`), and outputs go to `analysis/outputs/non_fraud/` instead of `analysis/outputs/`.
- Scripts `00`–`04` read their tables through the wrapper, so each produces the same files for the non-flagged users without any other change. Script `05` (fraud) is not run in this mode: it compares flagged and non-flagged users by definition.
- Both output folders stay git-ignored (ADR 0002). Run order: the scripts as before, then the same scripts `00`–`04` again with `EXCLUDE_FRAUD=1`.

### Data file

- `scripts/build-data.mjs` builds the same datasets from `analysis/outputs/non_fraud/` and stores them under `non_fraud` in `src/generated/data.json`, with the same user ID columns dropped.
- Fraud fields of `headline_numbers` (`fraud_*`) are left out of the non-fraud set, so the Executive tab's fraud KPIs and the health scorecard's fraud row keep describing all users.
- When the non-fraud folder is missing the build still succeeds and the toggle is not shown.

### Dashboard

- A switch in the filter bar, "Fraud-flagged users: Include / Exclude". Default: Include. It is not a filter dimension: it swaps the data source, so it works with the country, tier and date filters and with every chart and table.
- With Exclude on, every tab except Fraud reads the non-fraud datasets (shallow merge over the full data). The Fraud tab always shows all users and says so.
- A banner under the filter bar while Exclude is on: it shows how many users remain and says that the written findings and tab headlines describe all users.
- The setting is part of the URL (`?users=genuine`), so a link opens in the same view.

### Royalty leakage card (added 2026-12-19)

- The Fraud tab gets a card "Royalty leakage on the top tracks": the 15 most-played tracks, each split into plays from flagged accounts and plays from other users (all-user plays minus the non-fraud set's plays, in `src/lib/leakage.ts`). Royalties are paid per play, so flagged plays stand for royalties paid on flagged listening; the data has no royalty rate, so the card counts plays, not money.
- A line under the chart compares the flagged share of the top 20 tracks' plays (76.5%) with the flagged share of all plays (70.2%).
- Track plays are not split by country, tier or month, so the card ignores those filters and says so.

### Royalty leakage by artist (added 2026-12-19)

- A second card beside the track card, "Royalty leakage by artist", splits each artist's session revenue into revenue from flagged accounts and from other users (`artistLeakage` in `src/lib/leakage.ts`, from `artist_performance` in both sets). It shows the 15 highest-earning artists; the note counts all 377: the flagged share of the top 20 artists' revenue against all revenue, and how many artists get more than half and more than 90% of their revenue from flagged accounts.
- It counts revenue, not plays, because royalties are paid out of revenue; the data still has no royalty rate, so the card does not claim payouts.
- Like the track card, it does not follow the filters (the artist tables have no country or tier).

## Tests

- Build: `non_fraud` exists, has no user ID columns, and its `headline_numbers.total_users` equals the full total minus the flagged users.
- App: turning the switch on changes the Executive MRR KPI to the non-fraud value, shows the banner, keeps the Fraud tab on all users, and survives a tab switch; turning it off restores the original value.
- URL: `?users=genuine` opens with the switch on.
- Leakage: flagged plays are never negative and add up with other plays to the total; on the committed data the top track is "Always Be My Baby" with 34 unflagged plays and the top-20 flagged share is 76.5%; the card renders on the Fraud tab, also with Exclude on.

## Done when

- The switch is live at `/2026-05-music-streaming/dashboard/`, every tab outside Fraud changes with it, tests and CI pass.
