# Spec: May 2026 dashboard, charts as tables

- Status: Implemented (2026-12-19)
- Applies to: `challenges/2026-05-music-streaming/dashboard/`
- Builds on: [filters](2026-05-filters.md)

## Goal

Every chart is a canvas with only its title as a label, so a screen reader hears "Fraud share by country, image" and nothing else, and nobody can copy a number off a bar. Each chart card should offer the same numbers as a plain table: readable by assistive technology, selectable, and following the same filters as the chart.

## Design

- **A switch in each chart card's header**, "Table" (and "Chart" to go back), a button with `aria-pressed`. It shows only when the card has a chart to draw and its data can be turned into a table. Each card remembers its own choice while the page is open; it is not stored in the URL.
- **The table comes from the chart's own option** (`chartTable` in `src/lib/chartTable.ts`), the object the card already builds for ECharts. So it always matches what the chart shows, under every filter and the fraud switch, with no second copy of each card's data logic.
  - Bar and line charts: one row per category (the category axis, whether horizontal or vertical), one column per series. The first column is "Month" when the categories are months, otherwise "Category".
  - Heatmaps: one row per y-axis category, one column per x-axis category.
  - Pie: category and the series' value. Sankey: from, to and value, one row per link.
  - Anything else (no category axis, an unknown series type) gives no table, and the switch is not shown.
- **Values are formatted as the chart formats them:** the series' or chart's tooltip `valueFormatter` first, then the unit of the value axis's label formatter (below). Compact formatters (`1.2k`) and tick-only formatters (year ticks) are skipped, because a table should show exact numbers. Otherwise numbers print with thousands separators and at most two decimals (three below 1). Missing values print as "–".
- **Table markup:** a real `<table>` with a visually hidden caption (the card title), `<th scope="col">` headers and `<th scope="row">` row labels, numbers right-aligned in tabular figures. The table scrolls inside the chart's height, with a sticky header, so the card keeps its size.
- **Units, not rounding, from the axis.** Tick formatters round ($5, 39%), so from an axis formatter the table takes only the unit, read from a sample value: dollars get cents, percentages one decimal (multiplied by 100 when the axis shows fractions as percent), seconds one decimal.
- **Row order.** A horizontal bar chart draws its first category at the bottom, so its table is reversed to read top to bottom as drawn. A heatmap with a single row (fraud by hour) is turned into one column.
- Charts whose tooltip uses a custom HTML formatter and whose axis has no usable formatter get a series `valueFormatter` where a unit matters: revenue share by tier, cohort retention, fraud share by hour (`pctValue` in `charts/common.ts`) and the Opportunities levers (dollars).
- **Phones.** Chart cards and panels get `min-w-0`, so a wide table (genre × country, cohort retention) scrolls inside its card instead of widening the page. This also fixed an older overflow at 375 px: the Top 20 artists and tracks and Engagement by tier panels made the Content and Listening tabs 423 and 479 px wide.

## Not in scope

- Download as CSV (the raw data is in the repo and linked from "Source").
- Tables for panels that are already text (KPIs, scorecard, fraud rules).

## Tests

- `chartTable` unit tests for each chart shape: vertical and horizontal bars, several series on two axes, a heatmap, a pie, a sankey, an option with no category axis (null), value objects (`{ value }`), formatter order and skipped compact formatters.
- App tests: the switch shows a table with the chart's rows and a caption, switches back, and is absent where data is missing.
- Every chart card in the real data gives a table with at least one row (a test renders each tab and switches all 29 cards).

## Done when

- Every chart card on the seven tabs has a working "Table" switch, and the tables follow the filters.
- Tests and build pass; checked in the browser on desktop and at 375 px.
