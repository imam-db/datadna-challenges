# October 2025: consumer financial complaints

- Challenge: [October 2025 DataDNA – Consumer Financial Complaints Analytics Challenge](https://datadna.onyxdata.co.uk/challenges/october-2025-datadna-consumer-financial-complaints-analytics-challenge/)
- The challenge has ended. **Not submitted**: the work started after the deadline, so it is in the gallery as `practice`, without a score.
- Dataset: `DataDNA-Dataset-Challenge-Consumer-Financial-Complaints-Dataset-October-2025.zip`. **The complaints are real**: they come from the Consumer Complaint Database of the US Consumer Financial Protection Bureau ([ADR 0011](../../docs/adr/0011-real-data-is-labelled.md)). **The company and response-time columns are not**: the analysis shows that they are random, and does not use them.

## The brief, in short

One row is one complaint about a financial product: date, state, product, issue, channel, and how and whether the company answered in time. The regulator wants to know when and where complaints rise, which products and issues cause them, how fast companies answer, which companies stand out for their market share, and what should worry it.

## What is here

| Path | What |
| --- | --- |
| `analysis/findings.md` | The findings report: headline numbers, top findings, recommendations, method notes and what the data cannot show |
| `analysis/scripts/` | Python (pandas, SciPy): `common.py` (loading, intervals), then `01_fraud.py`, `02_late.py`, `03_volume.py` and `04_source.py` (which columns are real) |
| `analysis/scripts/05_dashboard_data.py` | Collects the outputs and the findings' lists into `analysis/outputs/dashboard.json` |
| `dashboard/` | Six-tab dashboard. Vite + React + TypeScript + Tailwind 4 + ECharts ([spec](../../docs/specs/2025-10-consumer-complaints.md)) |

## Reproduce

1. Download the dataset ZIP from the challenge page and unzip it into `data/` in this folder (ignored by git, ADR 0002). Rename the workbook to `complaints.xlsx`.
2. From this folder, run the scripts in `analysis/scripts/`: `01` to `04` in any order, then `05`. The first run also saves the sheets as CSV, which makes later runs fast. The scripts write `analysis/outputs/` (also ignored by git) and print the numbers in the findings.
3. Dashboard: `cd dashboard && npm install`, then `npm run dev` (it runs `npm run data` first, which copies `analysis/outputs/dashboard.json` to `src/generated/data.json`). That file is committed so the dashboard can be published: totals only ([ADR 0004](../../docs/adr/0004-published-dashboards-in-the-gallery.md)). `npm test` works without the dataset. Live at [datadna.vvizh.com/2025-10-consumer-complaints/dashboard/](https://datadna.vvizh.com/2025-10-consumer-complaints/dashboard/).
