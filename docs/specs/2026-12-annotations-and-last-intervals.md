# Chart annotations, the last intervals, fewer repeats

Status: done (2026-12-22). Applies to all three dashboards.

## Goal

The key moment of a trend should be marked on the chart, not only described above it; the last headline numbers without an interval should get one; and no card should say its title twice.

## Design

### 1. Annotations

- `callout()` in `src/lib/panels.ts` (identical in each dashboard) marks a point with a short label (ECharts `markPoint`). The text and position come from the data, never typed in. One or two per chart.
- November: ICU peak and ED low (pandemic trend), excess deaths peak and latest quarter, burnout and vacancy peaks, the year UK waits passed the EU's, the UK burnout peak, and the peak quarter of the chosen country.
- May: the December 2024 reconciliation batch, only when the selection includes it.
- December already marks the reset on its turnover trend; nothing added.

### 2. Intervals

- **May, recommendation 2** (`11_cancellation_intervals.py`): session length before a paid cancellation, the share that came back (Wilson), MRR cancelled and not back a month, missed revenue per cancellation and the MRR kept by the retention lever. Whole users are resampled 2,000 times, so both windows of one user stay together. The dashboard shows them only without a country, tier or month filter: they were computed for all users, and for users without a fraud flag.
- **November, Countries tab** (`07_countries.py`): 95% t intervals over the country's regions, one mean per region. With 4 to 12 regions a bootstrap would come out too narrow. The wait ratio uses linearised residuals.
- When the average of all regions lies inside a country's interval, its KPI has no judgement colour ([ADR 0008](../adr/0008-kpi-colour-means-a-judgement.md)) and the title says "not clearly different from all regions" instead of "above" or "below".

### 3. Repeats

- The MRR sparkline on May's Executive tab goes: the MRR chart is directly below it.
- "Why" texts that opened by repeating the title now start with what the title does not say.

## Tests

- `callout()`; the peaks marked in November's charts equal the largest values in the data; every country has intervals that contain its values; the Countries title for a country inside and outside its interval.
- May: intervals shown without filters and gone with one; no sparkline on the Executive tab.
- Folds, title lines and annotations of all three dashboards checked in the browser, desktop and phone.

## Done when

- The charts above carry their marks without colliding with lines or labels.
- Recommendation 2 and the six Countries KPIs show an interval.
- Tests pass in all three dashboards; changed gallery images retaken.
