# November 2026: UK and global health system performance

- Challenge: [November 2026 DataDNA – Health System Performance Analytics Challenge](https://datadna.onyxdata.co.uk/challenges/november-2026-datadna-health-system-performance-analytics-challenge/)
- Deadline 24 November 2026. **Not submitted**: the work started after the deadline, so it is in the gallery as `practice`, without a score.
- Dataset: the corrected reissue (`DataDNA-Dataset-Challenge-2026-11-Health-System-Performance-1.zip`). All performance, workforce and spending figures are simulated and the 212 health system regions are fictional; findings about named countries describe the scenario, not the real countries.

## The brief, in short

An international health policy unit wants a board-level view of how health systems coped from 2018 to 2024: how deep the pandemic shock was in intensive care and emergency departments and how long it lasted, which systems cleared their elective backlogs, how the United Kingdom compares with the EU member countries on waits, spending, vacancies and burnout, how burnout relates to vacancies, and how recorded chronic disease and cancer are trending.

The dataset is a star schema: three dimensions (32 countries, 28 quarters with a pandemic phase, 212 health system regions) and two facts (quarterly performance per region, an annual staff survey per region). Every metric is a rate, share, per-person figure or index, so every number is an average, never a sum.

## What is here

| Path | What |
| --- | --- |
| `analysis/findings.md` | The findings report: headline numbers, top findings, recommendations for the board, method notes and what the data cannot show |
| `analysis/scripts/` | Python (pandas): `common.py` (loading, checks, United Kingdom / EU / other high-income filters, slopes), then `01_shock.py` to `05_disease.py`, one per analysis area, and `07_countries.py` for the per-country view |
| `analysis/scripts/06_dashboard_data.py` | Collects the outputs and the findings' lists into `analysis/outputs/dashboard.json` |
| `dashboard/` | Eight-tab dashboard (summary, pandemic shock, electives, spending, workforce, disease trends, countries, method). Vite + React + TypeScript + Tailwind 4 + ECharts ([spec](../../docs/specs/2026-11-health-systems.md)) |

## Reproduce

1. Download the dataset ZIP from the challenge page and unzip it into `data/` in this folder, so the CSVs are in `data/data/` (ignored by git, ADR 0002).
2. From this folder, run each script in `analysis/scripts/` in order, with `07_countries.py` before `06_dashboard_data.py`. They write `analysis/outputs/` (also ignored by git), print the numbers in the findings and assert their checks.
3. Dashboard: `cd dashboard && npm install`, then `npm run dev` (it runs `npm run data` first, which copies `analysis/outputs/dashboard.json` to `src/generated/data.json`). That file is committed so the dashboard can be published: aggregates only ([ADR 0004](../../docs/adr/0004-published-dashboards-in-the-gallery.md)). `npm test` works without the dataset. Live at [datadna.vvizh.com/2026-11-health-systems/dashboard/](https://datadna.vvizh.com/2026-11-health-systems/dashboard/).
