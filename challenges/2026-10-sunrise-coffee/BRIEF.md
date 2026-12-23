# October 2026: Sunrise Coffee Chain

- Challenge: [October 2026 DataDNA – Sunrise Coffee Chain Analytics Challenge](https://datadna.onyxdata.co.uk/challenges/october-2026-datadna-sunrise-coffee-chain-analytics-challenge/)
- The challenge has ended. **Not submitted**: the work started after the deadline, so it is in the gallery as `practice`, without a score.
- Dataset: `DataDNA-Dataset-Challenge-2026-10-Sunrise-Coffee-Chain.zip`. The company is fictional and every figure is synthetic.

## The brief, in short

Sunrise Coffee runs 60 stores across the UK. Its Chief Commercial Officer suspects that performance differs sharply between formats and regions, and wants to know before the 2025 site selection which stores really drive the business, whether the loyalty programme brings extra sales, how the mix of espresso, filter coffee, food and retail beans is moving, and when the stores trade.

The dataset is a star schema: stores, products and dates, with a monthly profit and loss per store (1,440 rows) and a sample of daily trading (10,000 rows).

## What is here

| Path | What |
| --- | --- |
| `analysis/findings.md` | The findings report: headline numbers, top findings, recommendations, method notes and what the data cannot show |
| `analysis/scripts/` | Python (pandas): `common.py` (loading, checks, intervals), then `01_stores.py` to `04_calendar.py`, one per analysis area |
| `analysis/scripts/05_dashboard_data.py` | Collects the outputs and the findings' lists into `analysis/outputs/dashboard.json` |
| `dashboard/` | Eight-tab dashboard (summary, stores, one store, loyalty, revenue mix, calendar, new sites, method). Vite + React + TypeScript + Tailwind 4 + ECharts ([spec](../../docs/specs/2026-10-sunrise-coffee.md)) |

## Reproduce

1. Download the dataset ZIP from the challenge page and unzip it into `data/` in this folder, so the CSVs are in `data/data/` (ignored by git, ADR 0002).
2. From this folder, run each script in `analysis/scripts/` in order. They write `analysis/outputs/` (also ignored by git), print the numbers in the findings and assert their checks.
3. Dashboard: `cd dashboard && npm install`, then `npm run dev` (it runs `npm run data` first, which copies `analysis/outputs/dashboard.json` to `src/generated/data.json`). That file is committed so the dashboard can be published: aggregates only ([ADR 0004](../../docs/adr/0004-published-dashboards-in-the-gallery.md)). `npm test` works without the dataset. Live at [datadna.vvizh.com/2026-10-sunrise-coffee/dashboard/](https://datadna.vvizh.com/2026-10-sunrise-coffee/dashboard/).
