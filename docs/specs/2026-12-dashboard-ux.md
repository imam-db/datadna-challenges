# Spec: dashboard UX, KPI colour, phone tabs, short summaries

- Status: Implemented (2026-12-21)
- Applies to: the May, November and December dashboards (`challenges/*/dashboard/`), `e2e/`
- Decisions: [ADR 0008](../adr/0008-kpi-colour-means-a-judgement.md)

## Goal

From a UI and UX review of the three dashboards: make colour mean something, make the tabs usable on a phone, and make December's summary as quick to read as November's.

## Design

### 1. KPI colour (ADR 0008)

- `Kpi` (November, December) and `KpiTile` (May) take `tone: 'neutral' | 'good' | 'warn' | 'bad'`, default `neutral` (body text colour).
- Every tile is reviewed: sizes, counts, money and correlations are neutral; improvements and results that beat their comparison are good; problems are bad or warn. Computed tones (November's Countries tab) use `good` / `bad` / `warn`, never an accent default.

### 2. Tabs on a phone

- Below the `md` breakpoint (768 px) the tab bar is one row that scrolls sideways, and it sticks to the top of the screen while the page scrolls. The header and its inner wrapper use `display: contents` on a phone, so the bar's sticky box is the whole page, not the header.
- The selected tab is scrolled into view inside the bar (the bar scrolls, not the page).
- Choosing another tab while scrolled down brings the top of the new tab's content to just under the bar.
- From `md` up nothing changes: the tabs sit beside the title as before. May's filter bar keeps its own sticky behaviour from `md` up.

### 3. Short summaries

- December's `findings.md` gets "In short" (one sentence per top finding) and "Priorities in short" (one per priority); November's gets "Recommendations in short". `06_dashboard_data.py` publishes them as `short` and `recommendations_short` and asserts one short line per item, each under 260 characters.
- The Summary tab of both shows the short lists; the full findings and recommendations fold into one "Findings and recommendations in full" section.
- May's executive tab already shows three short findings and recommendations and is unchanged.

## Tests

- Dashboard unit tests: the summary shows the short lines and the fold; KPI tiles default to neutral; a tone class per tone.
- Smoke tests (phone project): the tab bar is one row (its height is one tab's), stays at the top after scrolling, and the page is no wider than the screen.

## Done when

- The three dashboards pass their unit tests, the gallery tests, the build and the smoke tests, locally and live.
- Gallery images are retaken where the Summary changed; the vvizh Series card image follows December's if it changed.
