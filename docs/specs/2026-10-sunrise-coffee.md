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
- Dashboard: the November dashboard's shell, chart helpers and conventions (ADRs 0003 to 0009). Eight tabs:

| Tab | Shows |
| --- | --- |
| Summary | The decision and three actions with their value, four KPIs, sales and profit by cost group, findings in one line each |
| Stores | Each store's monthly profit with its interval, cost against profit, sales in 2023 against 2024, regions; more: rent against sales, change by year, months by status |
| One store | Added later the same day; see below |
| Loyalty | Adoption against sales, extra sales seen against needed, adoption groups; more: member share, regions |
| Revenue mix | Shares by quarter, change a year, catalogue margins |
| Calendar | Day of the week with sales per staff hour, bank holidays, months against noise; more: 2023 against 2024 |
| New sites | A calculator for rent, staffing and sales, and every store against the 20% margin line |
| Method | Definitions, stores per region, what the data cannot show |

- New sites calculator: profit = sales × 60.2% − rent − staffing, where 60.2% is what is left of sales after goods and rewards across the estate. Starts at the estate's averages.

### Later on 2026-12-22: one store, a range, and what 80% means

- **One store**: a picker (also `#store/Name`, linked from the stores to review), six KPIs, and what sales, rent and staffing add to its profit against the average store. The three parts add up to the difference exactly, because profit is sales after goods and rewards, less rent, less staffing. A store is above or below average only when the average lies outside its 95% interval. Profit by quarter uses quarterly averages, not the monthly rows.
- **Range in the calculator**: the 95% range of a year's average month, ±1.96 × £10,600 ÷ √12, and the expected months with a loss. Checked in `01_stores.py`: the same spread predicts a loss in 15.6% of store-months (15.6% seen) and yearly averages that vary by £3,060 (£2,975 seen).
- **The 80%**: rent and staffing are part of the profit sum, so part of the link is arithmetic. The finding, the chart and the Method tab now say so, and give the exact split: staffing 63.5%, rent 22.7%, sales after goods and rewards 13.9%.

### 2026-12-23: the decision first, linked charts, one meaning per colour

- **Summary** opens with the first recommendation as its headline, then the three that carry money: reviewing three stores (£279,000 a year, 95% CI £259,000 to £299,000, if their rent and staffing came down to the average), the weekend trial (£519,000, £483,000 to £549,000, if wages follow hours) and the loyalty rewards (£865,000 a year at stake, not a saving). A site at the £25,000 limit earns £91,000 a year more than one at London's costs. The first two overlap, and the page says so. The text comes from "Recommendations in short" in `findings.md`; `01_stores.py` and `04_calendar.py` compute the money. KPIs go from six to four.
- **Linked charts** (`lib/linked.ts`): eight charts show stores. Pointing at one marks it, with its name, in the others on the tab; selecting it, or its name on the axis, opens it under One store. On a touch screen the first tap shows the numbers and offers a link. The tables link every store too, which is the way in by keyboard. The calculator keeps its values when the reader comes back.
- **Colour**: [ADR 0010](../adr/0010-one-meaning-per-chart-colour.md).

## Tests

- Scripts assert the dataset's shape, its identities, and headline numbers; `05_dashboard_data.py` checks the numbers quoted in the findings against the computed ones.
- `views.test.ts`: options and tables agree with the data, one value axis per grid, intervals contain their estimates, the calculator including break-even. `App.test.tsx`: every tab renders.
- Smoke tests for every tab, as for the other dashboards.

## Done when

- [x] Analysis, findings, dashboard and gallery entry with its preview image
- [x] Unit and smoke tests pass; looked at on desktop and phone widths
- [ ] Live and checked at `/2026-10-sunrise-coffee/dashboard/`
