# Spec: KPI sparklines, two panels instead of two axes, confidence intervals

- Status: Implemented (2026-12-21)
- Applies to: the May, November and December dashboards and their analysis scripts
- Follows: [dashboard UX](2026-12-dashboard-ux.md), [ADR 0008](../adr/0008-kpi-colour-means-a-judgement.md)

## Goal

From a review against the dashboard literature (Few, Tufte, Knaflic, *The Big Book of Dashboards*, Cairo): give KPIs visual context, stop using two value axes on one chart, and show how sure each number behind a recommendation is.

## Design

### 1. Sparklines in KPI tiles

- `Kpi` (November, December) and `KpiTile` (May) take an optional `spark: { values, label }`: a small SVG line under the value, the last point marked in the tile's tone, the first and last value in the accessible label ("from 72.3% in 2018 Q1 to 72.0% in 2024 Q4"). No axis, no gridlines: Tufte's word-sized graphic.
- A tile gets one only when the data has a time series of the same measure: November's Summary, Electives, Spending and Workforce tiles and the Countries tab; December's headcount, store turnover and absence; May's MRR (it follows the filters).

### 2. Two panels instead of two value axes

Seven charts drew two measures on one plot with a left and a right axis: May's MRR decomposition, sessions by hour, sessions and duration by month, plays and skip rate by release year; November's readmissions and length of stay, burnout and vacancies by year, beds and deaths by year. Each is now two panels stacked on one shared horizontal axis, each with its own scale and named above its axis; the pointer moves on both panels together. The tables are unchanged. The compact (phone) layout keeps the panels' vertical positions.

### 3. 95% confidence intervals for the numbers behind recommendations

All with a fixed seed and 2,000 resamples where bootstrapped; resampling is by the unit the data repeats on (country, site, user), not by row.

| Dashboard | Number | Method |
| --- | --- | --- |
| November | Correlations with recovery (drivers card), all four cuts | Fisher z interval |
| November | Burnout and vacancies, within countries (r = 0.73) and pooled | Bootstrap over countries |
| November | ED 4-hour gap, Post-Pandemic against Pre-Pandemic; excess deaths Post-Pandemic | Bootstrap over countries |
| November | UK elective wait ÷ EU in 2024; UK vacancy rate ÷ EU | Bootstrap over regions, UK and EU separately |
| December | Reset effect, difference in differences (−15.9 points) | Bootstrap over sites, stores and comparison sites separately |
| December | First-year resignation, referrals against job-board hires | Wilson interval per rate; bootstrap of the gap is not needed (independent hires) |
| December | Store eNPS against later turnover, correlation | Fisher z interval |
| May | Upgrade rate after a heavy Free month (16+ sessions) against none | Bootstrap over users |

- The scripts write the intervals into their JSON; the dashboards show them in the text ("−15.9 points, 95% CI −19.6 to −12.3"), in the tables, and as whiskers on the November drivers chart.
- `findings.md` gives the interval beside each of these numbers and a method note on how they were made; on synthetic data an interval describes the scenario's sampling noise, not real-world uncertainty.

## Tests

- Analysis scripts assert each interval contains its point estimate and is ordered.
- Dashboard unit tests: a sparkline renders with its label; no chart option has two value axes on one grid; the drivers table has its interval columns.
- Smoke tests unchanged: every chart still draws on every tab, desktop and phone.

## Done when

- All three dashboards pass unit tests, the gallery tests, the build and the smoke tests, locally and live; the gallery images are retaken where a Summary changed.
