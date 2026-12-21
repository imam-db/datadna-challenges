# Spec: December 2026, Wealdmere Group people analytics

- Status: Implemented (2026-12-21)
- Challenge: [December 2026 DataDNA – Wealdmere Group People Analytics Challenge](https://datadna.onyxdata.co.uk/challenges/december-2026-datadna-wealdmere-group-people-analytics-challenge/)
- Entry kind: `practice`. The deadline (15 December 2026) passed before the work started; nothing was submitted.

## Goal

Answer the brief's question for the People Director (did the April 2025 Store Rota and Pay Reset work, where is the company losing people, what should the 2027 people plan prioritise) with measured findings, each stating its measure, filter and period. Publish it like May 2026: a findings report, a React dashboard at `/2026-12-wealdmere/dashboard/` and a gallery entry.

## Scope

1. **Analysis** in Python (pandas), `challenges/2026-12-wealdmere/analysis/scripts/`, reading `data/` (git-ignored, ADR 0002) and writing `analysis/outputs/` (git-ignored).
2. **Findings** in `analysis/findings.md`: headline numbers, three to five top findings, recommendations for the 2027 plan, method notes, and what the data cannot show.
3. **Dashboard** in `challenges/2026-12-wealdmere/dashboard/`, same stack as May (ADR 0003), data committed as aggregates (ADR 0004).
4. **Gallery entry** in `src/data/entries.ts` with an image of the dashboard's summary tab. The vvizh Series card shows the newest piece, so it moves to December in a separate vvizh PR.

Not in scope: Power BI, a LinkedIn post, global filters that recompute every card (May needed cubes for that; add later if worth it).

## Method (from the brief, kept exactly)

| Measure | Definition |
| --- | --- |
| Month-end headcount | `fact_headcount_monthly` rows with `headcount_flag` TRUE; never summed across months, averaged instead |
| Leaving row | The colleague's monthly row whose `month_end_date` is the month end of `termination_date` |
| Voluntary turnover, annualised | Voluntary leaving rows ÷ month-end headcount rows in the same cut × 12. Group by the monthly row's site, shift and age band, so leavers and their denominator sit in the same group |
| Before and after | Pre-Reset (Jan 2024–Mar 2025) against Post-Reset (Jul 2025–Sep 2026); the Transition quarter is left out. Stores against the sites that did not take part (distribution centres, contact centre); head office shown separately. The difference of the two changes is a difference-in-differences estimate, not proof of cause |
| First-year resignations by source | Hire cohort hired from 1 January 2024 to 30 September 2025, so each hire has a full first year inside the window; share resigning (voluntary) within 365 days |
| Absence rate | `working_days_lost` ÷ `available_working_days`; shifts filter each table by its own `shift`; quarters by `quarter_of_year` of `start_date` against the months of that quarter |
| Time to fill | Median `days_to_fill`, status Filled or Offer Accepted; external sources leave out Internal |
| Offer acceptance | Sum of `offers_accepted` ÷ sum of `offers` |
| Gender pay gap | One snapshot, 30 April 2026, `headcount_flag` TRUE: (male median `hourly_rate` − female median) ÷ male median. Base pay only, not the statutory calculation. Within grade: the same per `grade_code` |
| eNPS | % scoring 9–10 minus % scoring 0–6, per wave; a site only with at least 10 responses in that wave; never site × tenure band |
| Store eNPS against later turnover | Each store's eNPS in a wave against its annualised voluntary turnover in the six months after the wave closed (October 2024 and October 2025 waves; June 2026 has only three months after it, reported as such). Correlation across stores, with the number of stores |

Every figure is reported for the whole company and, where the brief asks, store by store. When a pattern is not there, the findings say so with the cut used.

## Analysis scripts

| Script | Writes |
| --- | --- |
| `common.py` | Shared loader (`load()`): typed tables, the leaving-row flag, period labels; `turnover()` |
| `01_reset.py` | `reset.json`: turnover by site type and period, monthly turnover series for stores and non-stores (rolling 3 months), per-store pre/post change, leaver reasons pre/post for stores, eNPS by wave and group, store eNPS against six-month turnover |
| `02_turnover.py` | `turnover.json`: tenure at exit for voluntary leavers, first-year resignation by source, voluntary turnover by age band and by site type |
| `03_recruitment.py` | `recruitment.json`: median time to fill by job family, offer acceptance and funnel by source |
| `04_absence.py` | `absence.json`: absence rate by site type, shift, quarter of year, reason; long-term share |
| `05_pay.py` | `pay.json`: median gap at 30 April 2026, per grade, gender mix by grade and site type and shift, and the gap if each grade had the company gender mix |
| `06_dashboard_data.py` | `dashboard.json`: everything the dashboard reads, aggregates only, with checks that its totals match the other outputs |

Each script prints its numbers and asserts its own checks (for example: headcount from the snapshot equals the employees in post on that date from `dim_employee`).

## Dashboard

Vite + React + TypeScript + Tailwind 4 + ECharts, copied from the May dashboard's shell (tab shell, chart card with the Table switch, KPI tile, sortable table, data loaded at runtime as in ADR 0006). Tabs in the URL hash:

| Tab | Content |
| --- | --- |
| Summary | KPIs (month-end headcount Sep 2026, voluntary turnover last 12 months, store change pre/post, absence rate, median pay gap), the store and non-store turnover line with the reset periods shaded, top findings and the 2027 priorities |
| The reset | Turnover by site type pre/post (difference-in-differences), every store's change (sorted bars), leaver reasons pre/post, eNPS by wave and group, store eNPS against later turnover (scatter) |
| Losing people | Tenure at exit, first-year resignation by source, turnover by age band |
| Recruitment | Median time to fill by job family, offer acceptance by source, funnel |
| Absence | Rate by site type, shift and quarter of year against the company rate, reasons |
| Pay | Median gap, gap per grade, gender mix by grade and by site type and shift |

Every chart carries the footer "Synthetic data, DataDNA December 2026 challenge." on the page and a one-line note on its measure and cut. Survey results with fewer than 10 responses are not shown.

## Data published

`dashboard/src/generated/data.json`: totals, rates, monthly series, per-site and per-store aggregates, per-grade aggregates. No `employee_id`, `requisition_id` or `response_id`, no per-colleague rows. A test fails if any of those keys appears.

## Tests

- Analysis: the scripts' own asserts.
- Dashboard (Vitest): views turn the data into chart rows; every tab renders; the footer is present; no ID keys in the data; survey groups under 10 responses are absent.
- Gallery: the entry passes the existing entry rules (image exists, alt says synthetic, finding ≤160 characters with numbers visible in the image, dashboard path and committed data).
- Smoke (Playwright): the December dashboard loads and every tab shows its first chart.

## Changes

### 2026-12-21: the reset in people, early leavers, numbers from the data

- `01_reset.py` adds what the reset is worth: at the stores' average headcount after the reset (1,805), their old rate moved as the comparison sites moved (40.3%) gives 728 resignations a year against 441 actual, **about 287 avoided**. Requisitions opened a month by site type, before and after (stores 78.3 → 48.6). No costs are in the data, so no pounds.
- `02_turnover.py` adds turnover by service (first year from `tenure_months` under 12) and by age band, before and after, stores against the comparison sites, and store first-year turnover by source before and after. The reset cut store first-year turnover from 79.3% to 51.6% (comparison sites 60.5% → 55.3%) and store 18–24 turnover from 72.3% to 39.2% (comparison sites unchanged at about 52%).
- Findings: headline row for the 287, finding 3 and recommendations 1 and 4 rewritten (first-year support for under-25s now aimed at the contact centre and distribution centres), and a "What it is worth" / "Who it kept" part in the reset section.
- Dashboard: a KPI row on The reset tab (resignations avoided, beyond the comparison sites, store requisitions a month, store first-year turnover) and two cards on Losing people (early leavers and age bands before and after). Every number in a chart description now comes from the data through `src/lib/facts.ts`; `facts.test.ts` checks the numbers and the wording around them (for example that the stores that rose are mostly small). Gallery image retaken (1600×1580).

### 2026-12-21: evidence and method in the dashboard

- **Survey statements.** The Reset tab shows store scores on the five statements per wave (full 1–5 scale), so the claim that eNPS moved with the rota and pay statements has a chart behind it: rota 2.91 → 3.84, pay 2.89 → 3.74, career only 3.11 → 3.47.
- **Store-level variation.** A scatter of each store's Pre-Reset turnover against its change, sized by headcount (correlation −0.78), next to the 60-bar list.
- **Method tab.** Month-end headcount by month and site type (the brief's first check; the last month must equal the headcount KPI), then "How the numbers are measured" and "What the data cannot show", both read from `analysis/findings.md` by `06_dashboard_data.py`, so the report and the dashboard cannot disagree. The method notes gained Periods, The reset in people, First-year resignations by source and Recruitment.
- Tests check that the rota and pay statements moved most and career least, the correlation, that the headcount by site type adds up to the KPI, and the Method tab.

### 2026-12-21: performance of leavers and involuntary turnover

- `07_performance.py` measures voluntary turnover by the leaver's latest `performance_rating` and involuntary turnover by site type, reason and period. Among rated colleagues turnover only runs from 17.1% (Outstanding) to 21.5% (Developing); "Not Yet Rated" (58.7%) is the first year. In stores, Strong and Outstanding turnover fell from 24.2% to 15.2% after the reset, about 112 → 71 such leavers a year, and they are not a larger share of leavers than of headcount.
- Involuntary turnover (385 leavers) stayed flat in stores (5.8% → 5.3%), so resignations were not replaced by dismissals; counting every leaver, stores fell 15.1 points more than the comparison sites (15.9 for voluntary only). Failed probation is 2.5% of hires. The script asserts the involuntary change stays under 2 points, so a regenerated dataset that broke this reading would fail.
- Findings: two headline rows, a sentence in finding 1, and a "Who leaves: performance and dismissals" section, including a note that 29 of 111 capability dismissals were of colleagues last rated Strong or Outstanding.
- Dashboard: two cards on Losing people (turnover by rating before and after; voluntary against involuntary before and after), numbers read from the data and checked in `facts.test.ts`. Gallery image retaken (1600×1643).

### 2026-12-21: narrow charts (phones and the three-column grid)

- Checked every tab at 375 px: no page scrolls sideways, but category labels collided ("3-6 months6-12 months", "Not Yet RatedDeveloping"), the eNPS legend on the right covered the lines, and long legends were cut off. The same happened on 1280 px laptops, where the three-column cards are only about 360 px wide.
- `src/lib/compact.ts` gives any chart narrower than 420 px a compact layout, decided by the chart's own width rather than the device: one scrolling legend line at the top, category labels wrapped to their slot (9 px when a word does not fit, and a long word may borrow up to 30% of the next slots rather than be split), value labels dropped when four bars share a group (the tooltip and table keep them), and reference-line labels at the right end. `EChart.tsx` applies it from its resize observer. Desktop cards at 1600 px (about 460 px) are unchanged.
- Tilted and upright labels, and a formatter that inserted hyphens, were tried and dropped: each threw the value axis off in ECharts (bars drawn below 0%).
- `compact.test.ts` covers wrapping, the legend move, dropped value labels, reference-line labels, the long-word width and that every view still works.

## Done when

- `analysis/findings.md` answers the six analysis areas, with method notes and caveats.
- The dashboard is live at `datadna.vvizh.com/2026-12-wealdmere/dashboard/` and the gallery shows the December entry first.
- CI green; CHANGELOG, roadmap, `docs/README.md` and `challenges/README.md` updated.
