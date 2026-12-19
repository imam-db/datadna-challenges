# 0005. Dashboard filters select users and read additive aggregates

- Status: Accepted
- Date: 2026-12-19

## Context

The May 2026 dashboard has country, tier and month filters, but only 13 of its 38 cards follow any of them. Each card reads a table that was aggregated once for the whole dataset; the app can only drop rows from it (keep the France bar), not recompute it for France. Anyone who picks a country sees most of the dashboard stay the same.

Recomputing needs data below the finished tables. The dataset itself cannot be published (ADR 0002), and the committed data must stay aggregates without user IDs (ADR 0004).

The filters also need one meaning. Sessions and subscription events carry the tier and country at the time; users carry a home country and a current tier. Counting distinct listeners only adds up across filter values if each user falls in exactly one value.

## Decision

- **Filters select users.** Country is the user's home country, tier is the user's current tier, and the fraud switch selects flagged or other users. Together they split the 961 users into at most 60 segments (10 × 3 × 2), and every user is in exactly one.
- **The date range selects months of activity**: sessions and subscription events by the month they happened. Cards that describe users rather than periods (lifetime value, tier mix, fraud rates by group) ignore it and say so.
- **Filterable cards read cubes**: tables of counts and sums keyed by segment and, where it matters, month, hour, weekday, genre, device or age group. The app adds up the cells the filters select and computes rates and averages from the sums. Distinct-user counts are only stored per segment, where they add up.
- Cubes hold counts and sums only, never user IDs or per-user rows, and are written by a separate script, `analysis/scripts/06_filter_cubes.py`.
- Cards whose numbers cannot be rebuilt from sums (medians, top-N lists over hundreds of tracks, early-listening quartiles, tier migrations) keep their current data and keep saying which filters they ignore.

## Options considered

- **Keep dropping rows from finished tables** — cheap, but it is the reason most cards ignore the filters.
- **Publish session-level data and aggregate in the browser** — every card would follow every filter, but it publishes the dataset (ADR 0002) and is several megabytes.
- **Precompute every card for every filter combination** — 2^10 country sets alone; not workable.
- **Tier at the time of the session** — closer to how the Revenue by tier chart reads, but a user who changed tier would sit in several cells and listener counts would no longer add up.
- **Month on every cube** — would let the hour, weekday and genre charts follow the date range too, but multiplies their size by 48 for a small gain.

## Consequences

- Most cards now follow country, tier and the fraud switch; cards built on monthly data also follow the date range.
- A tier filter means "users now on this tier". The Revenue by tier chart still splits their sessions by the tier they were on at the time, so it can show Free sessions with the Premium filter on: users who upgraded later.
- Segments are small (16 users on average), so a cube cell can describe very few users. Cubes stay at segment level or coarser, and never key by signup month or anything finer than a quarter.
- The data file grows by the size of the cubes; the analysis needs one more script run before `npm run data`.
