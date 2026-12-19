# May 2026: music streaming platform

- Challenge: [May 2026 DataDNA – Music Streaming Platform Performance Analytics Challenge](https://datadna.onyxdata.co.uk/challenges/may-2026-datadna-engagement-subscription-churn-content-performance-analytics-challenge/)
- Ran 1–24 May 2026 (deadline 24 May). **Not submitted**, so it is in the gallery as `practice`, without a score. The gallery image is the dashboard's Executive tab at 1600×1040.
- All data is synthetic.

## The brief, in short

A mid-sized music streaming platform (no company name given) shares four years of data, January 2021 to December 2024, across 10 markets. Leadership wants to know where the opportunities and risks are and what to do next: revenue and subscription health, how people listen, which content performs, which users are worth most, and how much of the activity is fraud or bad data.

The dataset is a star schema: nine dimensions (user, artist, track, genre, device, playlist, subscription plan, country, date), a playlist–track bridge, and two facts (listening sessions, subscription events). About 224,000 sessions, 3,640 subscription events and 961 users.

## What is here

| Path | What |
| --- | --- |
| `analysis/findings.md` | The findings report: headline numbers, top findings, recommendations |
| `analysis/scripts/` | Python (pandas) scripts, run in order `00` to `06`; `scope.py` picks all users or, with `EXCLUDE_FRAUD=1`, only users without a fraud flag |
| `dashboard/` | Six-tab dashboard (executive, revenue, listening, content, segments, fraud) with a global country/tier/date filter. Vite + React + TypeScript + Tailwind 4 + ECharts, like the gallery ([ADR 0003](../../docs/adr/0003-challenge-dashboards-in-react.md)) |
| `dashboard/spec/` | Requirements, design and task list. Written for the earlier vanilla-JS plan; `tasks.md` notes the switch to React and lists the deviations |

## Reproduce

1. Download the dataset ZIP from the challenge page and unzip the CSVs into `data/` in this folder (ignored by git, ADR 0002).
2. `pip install -r analysis/requirements.txt`, then run each script in `analysis/scripts/` from this folder. They read `data/` and write `analysis/outputs/` (also ignored by git). Then run `00` to `04` again with `EXCLUDE_FRAUD=1` set: they write the same files without fraud-flagged users to `analysis/outputs/non_fraud/`, which the dashboard's "Fraud-flagged users: Exclude" switch reads ([spec](../../docs/specs/2026-05-non-fraud-view.md)). `06_filter_cubes.py` (after `04`) writes `analysis/outputs/cubes.json`, the sums the dashboard filters add up ([spec](../../docs/specs/2026-05-filters.md)).
3. Dashboard: `cd dashboard && npm install`, then `npm run dev` (it runs `npm run data` first, which reads `analysis/outputs/` and writes `src/generated/data.json`). That file is committed so the dashboard can be published: aggregates only, user ID columns dropped ([ADR 0004](../../docs/adr/0004-published-dashboards-in-the-gallery.md)). Review it before committing a regenerated copy. `npm test` works without the dataset; `npm run build:published` builds from the committed data. Live at [datadna.vvizh.com/2026-05-music-streaming/dashboard/](https://datadna.vvizh.com/2026-05-music-streaming/dashboard/).
