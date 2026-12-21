# Direct labels and fewer colours

Status: done (2026-12-21). Applies to all three dashboards.

## Goal

A reader should not have to match a colour in a legend to a line in the chart. Lines carry their names at their ends, and charts use colour only for what the title talks about.

## Design

### 1. Line charts: names at the line ends

- One shared helper, `src/lib/labels.ts` (identical in each dashboard), turns a line chart's legend into end labels: ECharts `endLabel` in the line's colour, and the grid's right margin widened to fit the longest name. The legend row goes, and the grid gives that height back.
- Close line ends would overprint their labels. ECharts' own `labelLayout.moveOverlap` did not move end labels (tried, with and without animation), so the helper estimates where each line ends in pixels (axis range rounded the way ECharts rounds it, chart height) and nudges the labels at least 13 px apart with `endLabel.offset`.
- The chart wrapper (`EChart.tsx`) applies it, so every line chart with a legend gets it, today and later. The chart options in `views.ts` and the tabs stay as they are, and so do the tables derived from them.
- Left alone:
  - charts whose legend names bars, scatter points or a mix (grouped bars keep a small key: labelling every bar would repeat the name on each one);
  - charts where the longest name would take more than 30% of the chart's width;
  - narrow charts (under 420 px, the phone layout), which keep the one-line scrolling legend from `compact.ts` in November and December and the legend in May.

### 2. Fewer colours

- Where a chart's colours do not carry the point, they become one colour, or grey with one highlight:
  - November, burnout against vacancy (seven colours, one per year): one colour; the year stays in the tooltip and the table.
  - December, absence by quarter (one line per year): earlier years in greys, the latest year in the accent colour.
  - December, eNPS by wave (six groups): Store in the accent colour and the contact centre in red, the two the title names; the other groups in grey (`#7c8794`, 5:1 on the card so their labels stay readable).
- May has no line chart with more than one line; its legends key grouped or stacked bars and stay.

## Tests

- `labels.ts`: a two-line chart loses its legend and gains end labels and right margin; bars, mixed charts, a single line, a narrow chart and a chart with long names are left alone; the input is not changed; two lines that end at the same value get labels at least 13 px apart.
- Smoke tests unchanged; checked by eye in the browser on desktop and phone.

## Done when

- Line charts with more than one line show names at the line ends on desktop, and the legend on a phone.
- The three charts above use one colour, or grey with highlights.
- Tests pass in all three dashboards; gallery images retaken.
