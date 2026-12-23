# March–April 2026: maritime terminals

- Challenge: [March-April 2026 DataDNA – International Maritime Logistics & Terminal Efficiency Analytics Challenge](https://datadna.onyxdata.co.uk/challenges/march-april-2026-datadna-international-maritime-logistics-terminal-efficiency-analytics-challenge/)
- The challenge has ended. **Not submitted**: the work started after the deadline, so it is in the gallery as `practice`, without a score. The gallery dates it April 2026, when it closed.
- Dataset: `DataDNA-Dataset-Challenge-International-Maritime-Logistics-Terminal-Efficiency.zip`. The company is fictional and every figure is synthetic.

## The brief, in short

Global Maritime Solutions runs 50 terminals. After the Suez Canal blockage of March 2021 its cargo handling times became uneven, and the executive team wants to know where the bottlenecks are, which terminals and vessel types underperform, and how a better allocation of terminals can cut movement times by 15%. It also asks when the Suez disruption shows up, which regions it hit, and whether night shifts take longer.

The dataset is a star schema: terminals, vessels and dates, with 15,000 cargo movements from 2021 to 2024.

## What is here

| Path | What |
| --- | --- |
| `analysis/findings.md` | The findings report: headline numbers, top findings, recommendations, method notes and what the data cannot show |
| `analysis/scripts/` | Python (pandas): `common.py` (loading, shuffle test, intervals), then `01_terminals.py` to `04_quality.py`, one per analysis area |
| `analysis/scripts/05_dashboard_data.py` | Collects the outputs and the findings' lists into `analysis/outputs/dashboard.json` |
| `dashboard/` | Five-tab dashboard (summary, terminals, causes, Suez and volume, method). Vite + React + TypeScript + Tailwind 4 + ECharts ([spec](../../docs/specs/2026-04-maritime-terminals.md)) |

## Reproduce

1. Download the dataset ZIP from the challenge page and unzip it into `data/` in this folder, so the CSVs are in `data/data/` (ignored by git, ADR 0002).
2. From this folder, run each script in `analysis/scripts/` in order. They write `analysis/outputs/` (also ignored by git), print the numbers in the findings and assert their checks.
3. Dashboard: `cd dashboard && npm install`, then `npm run dev` (it runs `npm run data` first, which copies `analysis/outputs/dashboard.json` to `src/generated/data.json`). That file is committed so the dashboard can be published: aggregates only ([ADR 0004](../../docs/adr/0004-published-dashboards-in-the-gallery.md)). `npm test` works without the dataset. Live at [datadna.vvizh.com/2026-04-maritime-terminals/dashboard/](https://datadna.vvizh.com/2026-04-maritime-terminals/dashboard/).
