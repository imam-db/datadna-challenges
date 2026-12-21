# Spec: November 2026, health system performance

- Status: Implemented (2026-12-21)
- Challenge: [November 2026 DataDNA – Health System Performance Analytics Challenge](https://datadna.onyxdata.co.uk/challenges/november-2026-datadna-health-system-performance-analytics-challenge/)
- Entry kind: `practice`. The deadline (24 November 2026) passed before the work started; nothing was submitted.
- Dataset: the corrected reissue (`DataDNA-Dataset-Challenge-2026-11-Health-System-Performance-1.zip`), which replaces the first November file.

## Goal

Answer the brief for the board of an international policy unit: how deep the pandemic shock was in acute care and how long it lasted, which systems cleared their elective backlogs, how the United Kingdom compares with the EU member countries on waits, spending, vacancies and burnout, how burnout relates to vacancies, and how recorded disease burden is trending. Every finding states its measure, filter and period, and a pattern that is not there is reported as such. Publish it like December: a findings report, a React dashboard at `/2026-11-health-systems/dashboard/` and a gallery entry.

## Scope

1. **Analysis** in Python (pandas), `challenges/2026-11-health-systems/analysis/scripts/`, reading `data/` (git-ignored, ADR 0002) and writing `analysis/outputs/` (git-ignored).
2. **Findings** in `analysis/findings.md`: headline numbers, three to five top findings, recommendations for the board, method notes, and what the data cannot show.
3. **Dashboard** in `challenges/2026-11-health-systems/dashboard/`, copied from the December dashboard (same stack, ADR 0003; data loaded at runtime, ADR 0006; compact layout for narrow charts), data committed as aggregates (ADR 0004).
4. **Gallery entry** in `src/data/entries.ts` with an image of the dashboard's summary tab. The vvizh Series card stays on December (the newest challenge month); November is only in the gallery.

Not in scope: Power BI, a LinkedIn post, filters that recompute every card.

## Method (from the brief, kept exactly)

| Measure | Definition |
| --- | --- |
| Any metric | The mean of the rows in the cut (region-quarters, or region-years for the workforce survey), as the brief's AVERAGE measures do; never a sum. Countries with more regions (United Kingdom and United States, 12 each) weigh more in a pooled average, exactly as in the brief's DAX |
| Phases | `dim_date[pandemic_phase]`: Pre-Pandemic 2018 Q1–2020 Q1, Acute Pandemic 2020 Q2–2021 Q3, Recovery 2021 Q4–2022 Q4, Post-Pandemic 2023 Q1–2024 Q4 |
| One country against a group | The United Kingdom's own rows against the rows of the 10 EU member countries (`is_eu_member` TRUE). The United Kingdom is not an EU member, so `is_eu_member` FALSE is never used as the comparison. "Other high-income countries" = `income_group` High income without the United Kingdom (18 countries) |
| Elective rise | Ratio of a country's average `elective_wait_weeks` in 2021 to its 2019 average; "a similar size" = within 0.3 of the overall ratio, stated with the band used |
| Back to 2019 | A quarter's average wait ÷ the country's 2019 average |
| Trend slope | Least-squares slope of the yearly averages on the year (2018–2024), in points a year; the brief's endpoint estimate ((2024 − 2018) ÷ 6) is shown beside it |
| Burnout and vacancies | Pearson correlation across all region-years; also within countries (each country's mean removed) and between country averages, so the reader can see where the link lives |

## Analysis scripts

| Script | Writes |
| --- | --- |
| `common.py` | Shared loader: typed tables joined to date and country, phase order, `uk()`, `eu()` and `other_high_income()` filters, slope helper |
| `01_shock.py` | `shock.json`: ICU occupancy, ED 4-hour and respiratory illness by phase and by quarter; ICU change Pre → Acute by country and WHO region; which metrics do not move (readmissions, length of stay) |
| `02_electives.py` | `electives.json`: waits by year; 2021 ÷ 2019 by country with the similar-rise count; Nordic countries and Germany by quarter against 2019; United Kingdom against its 2019 level and the EU by year |
| `03_spending.py` | `spending.json`: spending per person, United Kingdom against the EU, whole period and by year; EU countries one by one |
| `04_workforce.py` | `workforce.json`: burnout and vacancies by year; correlation (pooled, within, between); United Kingdom against the EU on vacancies; burnout 2022 → 2024 for the United Kingdom and the other high-income countries; region-year points for the scatter |
| `05_disease.py` | `disease.json`: cardiovascular disease and diabetes by WHO region and year with slopes; cancer incidence by income group and year with slopes and yearly change |
| `07_countries.py` | `countries.json`: the weighting check; per country, the phase means (ICU, ED, excess deaths, respiratory illness), yearly waits and spending, survey-year burnout and vacancies, quarterly excess deaths and a summary row; the same for all regions and the EU members. Run before 06 |
| `06_dashboard_data.py` | `dashboard.json`: everything the dashboard reads, with the findings' lists parsed from `findings.md`, and checks |

## Dashboard

Tabs in the URL hash: Summary (KPIs, the shock over time with phases shaded, one line per finding, recommendations, the full findings folded away), Pandemic shock, Electives, Spending, Workforce, Disease trends, Countries (a country picker, `#countries/<name>`), Method. Every chart has a one-line "why" whose numbers come from the data and a "how" note with the measure and cut; the footer "Synthetic data, DataDNA November 2026 challenge." is on every page.

## Data published

`dashboard/src/generated/data.json`: yearly, quarterly and phase averages by group, country and WHO region; region-year points for the burnout-vacancy scatter (region code, country, year, burnout, vacancy rate). Region codes are fictional and carry no people data. A test fails if `perf_id` or `workforce_id` appears.

## Tests

- Analysis: the scripts' own asserts (row counts 5,936 and 1,484; 32 countries; 10 EU members; every fact row's country matches its region's).
- Dashboard (Vitest): views, every tab renders, footer present, no ID keys, numbers in the text match the findings.
- Gallery: the entry passes the existing entry rules.
- Smoke (Playwright): the November dashboard loads and every tab shows its first chart.

## Changes

### 2026-12-21: excess deaths, health system model, diabetes age-adjusted

From the first review of the entry.

- **Excess deaths** (`excess_mortality_per_100k`) answer "how long the shock lasted" better than ICU occupancy, which was back to normal by 2023: they peak at 31.7 per 100,000 in 2021 Q1 and are still 10.3 Post-Pandemic, above zero in 31 of 32 countries. `01_shock.py` adds them by quarter and by country (all phases); the Pandemic shock tab gets "Excess deaths by quarter" and "Excess deaths after the pandemic, by country". Finding 1 and recommendation 3 mention them.
- **Health system model** (`dim_country[healthcare_model]`): `02_electives.py` adds, per model, the median 2021 ÷ 2019 and 2024 ÷ 2019 ratios with the range and the countries, and each Beveridge country's 2024 ÷ 2019. The reading is "no pattern": the ranges overlap, national health insurance looks low only because of its three Western Pacific countries, and the Beveridge systems end 2024 from 1.01 (Sweden) to 1.99 (United Kingdom). The Electives tab gets two cards; finding 2 and recommendation 4 say the model is not the lesson.
- **Diabetes is age-adjusted** (the data dictionary: adults aged 20 to 79, comparative prevalence), unlike cardiovascular disease and cancer. Its rise is therefore not population ageing. Finding 5, recommendation 5, the caveat on true incidence and the two disease charts now say so.

### 2026-12-21: a view by country, a shorter summary

From the same review.

- **Countries tab.** The brief asks to look at countries, not only the overall average. A picker (default United Kingdom; the choice is in the hash, `#countries/Japan`) shows six KPIs against all regions and five charts: ICU and ED by phase, excess deaths by quarter, the elective wait, vacancies and burnout by year, each against all regions (and the EU members for the yearly ones). Below, one table with the key measures for every country. Data from the new `07_countries.py`; tests check that the United Kingdom's numbers equal the ones on the other tabs.
- **Shorter summary.** `findings.md` gets an "In short" section, one sentence with its numbers per top finding; the Summary tab shows it and folds the full findings away ("Findings in full, with every cut"). `06_dashboard_data.py` checks there is one short line per finding.

### 2026-12-21: recovery drivers, weighting check, slow-moving measures

From a second review, which tested whether the recommendations are backed by the data.

- **Recommendation 1 rewritten.** It tied elective funding to filling vacancies. Across the 32 countries the 2024 wait against 2019 correlates with the vacancy rate at r = 0.37 (0.62 among high-income countries), but without the United Kingdom only 0.16 (0.15): the United Kingdom alone makes the link. Spending, burnout, doctors and beds do not line up with recovery either. The recommendation now asks to find the United Kingdom's own cause before funding any one, and a "no pattern" finding is added. `02_electives.py` writes `drivers` and `drivers_scatter` and asserts the no-UK correlations stay small; the Electives tab gets two cards.
- **Weighting check.** `07_countries.py` writes the headline numbers three ways (regions as in the brief, countries equally, by population); the Method tab and `findings.md` show the table. The pattern holds; the wait rise is 1.76 by population.
- **Slow-moving measures.** `01_shock.py` writes beds and all-cause deaths per 1,000 by year (beds fall every year, asserted); a card on the Pandemic shock tab.

## Done when

The findings answer every guiding question with a measured number and its cut, the dashboard is live with all tabs, the gallery shows the entry, CI and the live smoke tests pass, and CHANGELOG, roadmap and `challenges/README.md` are updated.
