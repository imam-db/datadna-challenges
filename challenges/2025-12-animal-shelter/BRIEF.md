# December 2025: animal shelter operations

- Challenge: [December 2025 DataDNA – Animal Shelter Operations Challenge](https://datadna.onyxdata.co.uk/challenges/december-2025-datadna-animal-shelter-operations-challenge/)
- The challenge has ended. **Not submitted**: the work started after the deadline, so it is in the gallery as `practice`, without a score.
- Dataset: `DataDNA-Dataset-Challenge-Animal-Shelter-Operations-December-2025.zip`. **The data is real**: records of the City of Long Beach Animal Care Services, California, which the city publishes on its open data portal ([ADR 0011](../../docs/adr/0011-real-data-is-labelled.md)).

## The brief, in short

One row is one animal's stay at the shelter: species, age, condition and reason for arrival, dates, and how it left. The shelter wants to know how arrivals and outcomes change over time, what drives live outcomes (adoption, return to owner, transfer), which animals stay longest or are at risk, and which actions would save more animals or shorten stays.

## What is here

| Path | What |
| --- | --- |
| `analysis/findings.md` | The findings report: headline numbers, top findings, recommendations, method notes and what the data cannot show |
| `analysis/scripts/` | Python (pandas): `common.py` (loading, intervals, like-for-like rates), then `01_cats.py`, `02_dogs.py` and `03_space.py` |
| `analysis/scripts/04_dashboard_data.py` | Collects the outputs and the findings' lists into `analysis/outputs/dashboard.json` |
| `dashboard/` | Five-tab dashboard. Vite + React + TypeScript + Tailwind 4 + ECharts ([spec](../../docs/specs/2025-12-animal-shelter.md)) |

## Reproduce

1. Download the dataset ZIP from the challenge page and unzip it into `data/` in this folder (ignored by git, ADR 0002). Rename the CSV to `shelter.csv`.
2. From this folder, run the scripts in `analysis/scripts/`: `01` to `03` in any order, then `04`. They write `analysis/outputs/` (also ignored by git) and print the numbers in the findings.
3. Dashboard: `cd dashboard && npm install`, then `npm run dev` (it runs `npm run data` first, which copies `analysis/outputs/dashboard.json` to `src/generated/data.json`). That file is committed so the dashboard can be published: totals only ([ADR 0004](../../docs/adr/0004-published-dashboards-in-the-gallery.md)). `npm test` works without the dataset. Live at [datadna.vvizh.com/2025-12-animal-shelter/dashboard/](https://datadna.vvizh.com/2025-12-animal-shelter/dashboard/).
