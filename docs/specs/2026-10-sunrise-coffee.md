# October 2026: Sunrise Coffee Chain

Status: in progress (2026-12-22). Practice entry: the challenge had ended when the work started.

## Goal

Answer the Chief Commercial Officer's questions: which stores, formats and regions make money, whether the loyalty programme brings extra sales, how the revenue mix moves, when the stores trade, and what that means for the 2025 site selection.

## What the data allows

Checked before designing anything:

- 60 stores × 24 months of profit and loss, complete and consistent with its dictionary.
- 10,000 daily rows covering 8,910 different store-days out of 43,800. 1,090 rows repeat a store-day with other figures, so daily rows are used for averages and shares, never for totals.
- **No Retail-Park stores**, although the brief asks to compare three formats: 58 are High-Street and 2 are Transport-Hub, both in Luton. Formats are shown, not ranked.
- The `profitability_status` label disagrees with the dictionary's own thresholds in 600 of 1,440 rows. The analysis uses the thresholds.
- Store sales do not differ beyond month-to-month noise, there is no repeating season, and staff hours do not follow sales. The report says so instead of ranking noise.

## Design

- Analysis: `common.py`, `01_stores.py`, `02_loyalty.py`, `03_mix.py`, `04_calendar.py`, `05_dashboard_data.py`. Every number behind a recommendation has a 95% interval (ADR 0009). Findings and recommendations are written once, in `analysis/findings.md`.
- Dashboard: the November dashboard's shell, chart helpers and conventions (ADRs 0003 to 0009). Seven tabs:

| Tab | Shows |
| --- | --- |
| Summary | Six KPIs, sales and profit by cost group, findings and recommendations in one line each |
| Stores | Each store's monthly profit with its interval, cost against profit, sales in 2023 against 2024, regions; more: rent against sales, change by year, months by status |
| Loyalty | Adoption against sales, extra sales seen against needed, adoption groups; more: member share, regions |
| Revenue mix | Shares by quarter, change a year, catalogue margins |
| Calendar | Day of the week with sales per staff hour, bank holidays, months against noise; more: 2023 against 2024 |
| New sites | A calculator for rent, staffing and sales, and every store against the 20% margin line |
| Method | Definitions, stores per region, what the data cannot show |

- New sites calculator: profit = sales × 60.2% − rent − staffing, where 60.2% is what is left of sales after goods and rewards across the estate. Starts at the estate's averages.

## Tests

- Scripts assert the dataset's shape, its identities, and headline numbers; `05_dashboard_data.py` checks the numbers quoted in the findings against the computed ones.
- `views.test.ts`: options and tables agree with the data, one value axis per grid, intervals contain their estimates, the calculator including break-even. `App.test.tsx`: every tab renders.
- Smoke tests for every tab, as for the other dashboards.

## Done when

- [x] Analysis, findings, dashboard and gallery entry with its preview image
- [x] Unit and smoke tests pass; looked at on desktop and phone widths
- [ ] Live and checked at `/2026-10-sunrise-coffee/dashboard/`
