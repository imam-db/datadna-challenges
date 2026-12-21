# Spec: chart titles that state the finding, a short May summary, readable small text

- Status: Implemented (2026-12-21)
- Applies to: the May, November and December dashboards
- Follows: [dashboard UX](2026-12-dashboard-ux.md), [sparklines, panels, intervals](2026-12-sparklines-panels-intervals.md)

## Goal

The remaining gaps from the review against the dashboard literature that are cheap to close: chart titles that only name the measure, May's long Executive texts, and small text below comfortable contrast.

## Design

### 1. Titles state the finding

- A chart that makes one point gets that point as its title (Knaflic: a reader who reads only the titles gets the story). The old descriptive title's information stays in the explanation under it and in the footnote on how it was measured.
- November and December data are fixed, so a title may carry a number, read from the data like the explanations.
- May's charts follow the filters. Its titles state what the whole dataset shows, without numbers, as its explanations already do.
- Charts with no single point (pickers, heatmaps of every genre and market, cohort grids, the scorecard, the opportunity levers, tables) keep a descriptive title.

### 2. A short May summary

- `findings.md` gets "In short" and "Recommendations in short" under the Executive summary: one line per top finding and recommendation, each under 260 characters.
- The parser publishes them as `short_findings` and `short_recommendations`; the Executive tab shows them, with the full three findings and recommendations folded under "Findings and recommendations in full", as December and November already do.

### 3. Small text contrast

- The muted text colour goes from `#8a8a8a` (5.4:1 on the card background) to `#a3a3a3` (7.4:1), in the CSS token and in the chart theme.
- Muted text is no longer faded with opacity (`text-muted/70`, `/80` were 3.3:1 and 3.9:1, below WCAG AA's 4.5:1).
- No text below 11 px: `text-[10px]` becomes `text-[11px]` (KPI labels, footnotes, table switches).
- The gallery page takes the same muted colour.

## Tests

- May: the parser reads the two short lists; the Executive tab shows them and the fold; every short line under 260 characters.
- All three: no class `text-muted/` and no `text-[10px]` in the source.
- Smoke tests unchanged.

## Done when

- Unit tests, gallery tests, build and smoke tests pass locally and live; gallery images retaken.
