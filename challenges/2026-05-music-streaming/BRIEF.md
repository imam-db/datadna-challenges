# May 2026: music streaming platform

- Challenge: [May 2026 DataDNA – Music Streaming Platform Performance Analytics Challenge](https://datadna.onyxdata.co.uk/challenges/may-2026-datadna-engagement-subscription-churn-content-performance-analytics-challenge/)
- Ran 1–24 May 2026 (deadline 24 May). **Not submitted**, so it appears in the gallery as `practice`, without a score, once there is a dashboard image.
- All data is synthetic.

## The brief, in short

A mid-sized music streaming platform (no company name given) shares four years of data, January 2021 to December 2024, across 10 markets. Leadership wants to know where the opportunities and risks are and what to do next: revenue and subscription health, how people listen, which content performs, which users are worth most, and how much of the activity is fraud or bad data.

The dataset is a star schema: nine dimensions (user, artist, track, genre, device, playlist, subscription plan, country, date), a playlist–track bridge, and two facts (listening sessions, subscription events). About 224,000 sessions, 3,640 subscription events and 961 users.

## What is here

| Path | What |
| --- | --- |
| `analysis/findings.md` | The findings report: headline numbers, top findings, recommendations |
| `analysis/scripts/` | Python (pandas) scripts, run in order `00` to `05` |
| `dashboard/` | A self-contained HTML dashboard, **unfinished**: utilities, state, filters and components with tests; tab renderers and the build script are not written yet (see `dashboard/spec/tasks.md`) |
| `dashboard/spec/` | Requirements, design and task list for the dashboard |

## Reproduce

1. Download the dataset ZIP from the challenge page and unzip the CSVs into `data/` in this folder (ignored by git, ADR 0002).
2. `pip install -r analysis/requirements.txt`, then run each script in `analysis/scripts/` from this folder. They read `data/` and write `analysis/outputs/` (also ignored by git).
3. Dashboard tests: `cd dashboard && npm install && npm test`.
