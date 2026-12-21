# December 2026: Wealdmere Group people analytics

- Challenge: [December 2026 DataDNA – Wealdmere Group People Analytics Challenge](https://datadna.onyxdata.co.uk/challenges/december-2026-datadna-wealdmere-group-people-analytics-challenge/)
- Ran 1–15 December 2026 (deadline 15 December, 23:59 UK time). **Not submitted**: the work started after the deadline, so it is in the gallery as `practice`, without a score.
- All data is synthetic (Wealdmere Group is fictional). The dataset is released under CC BY 4.0: "DataDNA December 2026 challenge (synthetic data)".

## The brief, in short

Wealdmere Group is a fictional UK home and living retailer: 60 stores, two distribution centres, a contact centre and a head office, about 2,800 colleagues. In April 2025 it gave store colleagues a Store Rota and Pay Reset (rotas four weeks ahead, at least 16 contracted hours for part-timers, pay above the National Living Wage uprating); the other sites did not get it. The People Director wants a review of January 2024 to September 2026 before writing the 2027 people plan: did the reset work, where is the company losing people, which recruitment channels to invest in, where sickness absence is highest, and whether the gender pay gap is a fairness or a structure issue.

The dataset is a people model: five dimensions (date, location, grade, job, employee) and four facts (monthly headcount snapshots, recruitment requisitions, absence spells, an anonymous engagement survey in three waves). There is no leaver flag: turnover is built from the snapshots and leaver dates.

## What is here

| Path | What |
| --- | --- |
| `analysis/findings.md` | The findings report: headline numbers, top findings, recommendations, method notes and what the data cannot show |
| `analysis/scripts/` | Python (pandas): `common.py` (loading, leaving rows, turnover), then `01_reset.py` to `05_pay.py`, one per analysis area |
| `analysis/scripts/06_dashboard_data.py` | Collects the outputs and the findings' lists into `analysis/outputs/dashboard.json` |
| `dashboard/` | Six-tab dashboard (summary, the reset, losing people, recruitment, absence, pay gap). Vite + React + TypeScript + Tailwind 4 + ECharts ([spec](../../docs/specs/2026-12-wealdmere.md)) |

## Reproduce

1. Download the dataset ZIP from the challenge page and unzip it into `data/` in this folder, so the CSVs are in `data/data/` (ignored by git, ADR 0002).
2. From this folder, run each script in `analysis/scripts/` in order. They write `analysis/outputs/` (also ignored by git) and print the numbers in the findings.
3. Dashboard: `cd dashboard && npm install`, then `npm run dev` (it runs `npm run data` first, which copies `analysis/outputs/dashboard.json` to `src/generated/data.json`). That file is committed so the dashboard can be published: aggregates only ([ADR 0004](../../docs/adr/0004-published-dashboards-in-the-gallery.md)). `npm test` works without the dataset. Live at [datadna.vvizh.com/2026-12-wealdmere/dashboard/](https://datadna.vvizh.com/2026-12-wealdmere/dashboard/).
