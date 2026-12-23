# September 2025: credit risk at Nova Bank

- Challenge: [September 2025 DataDNA – Credit Risk Analytics Challenge](https://datadna.onyxdata.co.uk/challenges/september-2025-datadna-credit-risk-analytics-challenge/)
- The challenge has ended. **Not submitted**: the work started after the deadline, so it is in the gallery as `practice`, without a score.
- Dataset: `DataDNA-Dataset-Challenge-Credit-Risk-Analytics-Dataset-September-2025.zip`. Nova Bank is invented. The loans are a [public dataset](https://www.kaggle.com/datasets/laotse/credit-risk-dataset) whose outcomes follow fixed rules, plus columns added for the challenge that are random. It is labelled synthetic.

## The brief, in short

The analyst works for Nova Bank, which lends to people in the US, the UK and Canada. Too many risky loans cost money, and too strict a policy turns good customers away. The bank wants to know who defaults and why, which factors matter most, how loan size, income, interest and terms affect risk, which early signs to watch, and how lending can become both safer and fairer.

## What is here

| Path | What |
| --- | --- |
| `analysis/findings.md` | The findings report: headline numbers, top findings, recommendations, method notes and what the data cannot show |
| `analysis/scripts/` | Python (pandas, SciPy, scikit-learn): `common.py` (loading, the six profiles), then `01_lines.py`, `02_rules.py`, `03_price_fairness.py` and `04_columns.py` (which columns mean something) |
| `analysis/scripts/05_dashboard_data.py` | Collects the outputs and the findings' lists into `analysis/outputs/dashboard.json` |
| `dashboard/` | Six-tab dashboard with a rule tester. Vite + React + TypeScript + Tailwind 4 + ECharts ([spec](../../docs/specs/2025-09-credit-risk.md)) |

## Reproduce

1. Download the dataset ZIP from the challenge page and unzip it into `data/` in this folder (ignored by git, ADR 0002). Rename the workbook to `credit.xlsx`.
2. From this folder, run the scripts in `analysis/scripts/`: `01` to `04` in any order, then `05`. The first run also saves the sheet as CSV, which makes later runs fast. The scripts write `analysis/outputs/` (also ignored by git) and print the numbers in the findings.
3. Dashboard: `cd dashboard && npm install`, then `npm run dev` (it runs `npm run data` first, which copies `analysis/outputs/dashboard.json` to `src/generated/data.json`). That file is committed so the dashboard can be published: totals only ([ADR 0004](../../docs/adr/0004-published-dashboards-in-the-gallery.md)). `npm test` works without the dataset. Live at [datadna.vvizh.com/2025-09-credit-risk/dashboard/](https://datadna.vvizh.com/2025-09-credit-risk/dashboard/).
