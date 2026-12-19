# Implementation Plan: Streaming Analytics Dashboard

> **Stack change (2026-12-19):** the dashboard is now a React 19 + TypeScript + Vite 8 + Tailwind 4 app with ECharts from npm, the same stack as the gallery site, instead of vanilla JS with CDN scripts and a Python build. WHAT it shows is unchanged (requirements and design still apply); HOW it is built changed:
>
> | Old plan | Now |
> | --- | --- |
> | `src/*.js` modules, DOM components | `src/lib/*.ts` (pure logic), `src/components/*.tsx`, `src/tabs/*.tsx`, `src/charts/*.ts` |
> | `state.js` pub/sub | `src/lib/state.ts` store + `useSyncExternalStore` in `src/store.tsx` |
> | `router.js` | `src/lib/router.ts` (pure hash helpers) + `useHashTab` in `src/App.tsx` |
> | `build.py` inlining everything into one HTML | `scripts/build-data.mjs` writes `src/generated/data.json`; `npm run build` emits `dist/` |
> | CDN ECharts, Tailwind, Papa Parse | npm `echarts` (modular, SVG renderer), Tailwind via Vite, `papaparse` in the data script only |
> | Colours `#1DB954` on `#0a0a0a` | Gallery tokens: `#060d0a`, `#39ff8f`, `#e8e8e8`, `#8a8a8a`; DM Serif Display / DM Sans / DM Mono |
>
> Deviations from the old spec are listed at the end of this file. Ticks below mean done in the React version.

## Overview

This plan implements a self-contained, single-page HTML analytics dashboard that visualizes pre-computed music streaming data across six thematic tabs. The implementation proceeds in layers: project scaffolding → pure utility modules → state management → UI components → tab renderers → build script → integration wiring. Each step builds on the previous, ensuring no orphaned code.

## Tasks

- [x] 1. Set up project structure and core utilities
  - [x] 1.1 Create directory structure and install dependencies
    - Create `dashboard/` directory with `src/`, `src/charts/`, `src/components/`, `tests/` subdirectories
    - Create `package.json` with Vitest and fast-check as dev dependencies
    - Create `vitest.config.js` configured for ESM
    - Create `dashboard/template.html` shell with CDN links for ECharts 5.x, Tailwind CSS, and Papa Parse
    - _Requirements: 1.5, 1.6, 14.3_

  - [x] 1.2 Implement formatters module (`src/formatters.js`)
    - Implement `formatCurrency(value, options)` — USD-formatted string with sign handling and configurable precision
    - Implement `formatPercent(value, options)` — supports 0–1 and 0–100 input ranges
    - Implement `formatCompactNumber(value)` — compact strings (1.2K, 3.4M) for values ≥ 1000
    - Implement `formatDate(isoString, granularity)` — supports day, month, year granularities
    - All formatters return `"—"` for non-finite inputs (NaN, Infinity, -Infinity)
    - All formatters are pure functions with no global state dependency
    - _Requirements: 13.1, 13.2, 13.3, 13.4, 13.6, 13.8, 13.10_

  - [~]* 1.3 Write property tests for formatters
    - **Property 1: Formatter round-trip preservation**
    - **Property 2: Non-finite input fallback**
    - **Validates: Requirements 13.8, 13.6, 15.4**

  - [x] 1.4 Implement CSV row parser module (`src/parsers.js`)
    - Implement `parseCsvRow(row, schema)` — coerces string values to number, boolean, date, or string based on schema
    - Return `null` for un-coercible values with `_errors` array entry
    - Ensure idempotence: parsing an already-parsed record returns equivalent result
    - _Requirements: 13.5, 13.7, 13.9, 13.10_

  - [~]* 1.5 Write property tests for CSV row parser
    - **Property 3: CSV row parser type coercion**
    - **Property 4: CSV row parser idempotence**
    - **Validates: Requirements 13.5, 13.7, 13.9**

- [x] 2. Implement state management and filtering
  - [x] 2.1 Implement filter state manager (`src/state.js`)
    - Implement `GlobalFilterState` object with `countries`, `tiers`, `dateRange` fields
    - Implement `getState()`, `setCountries()`, `toggleCountry()`, `setTiers()`, `toggleTier()`, `setDateRange()`, `reset()`
    - Implement pub/sub: `subscribe(callback)` returns unsubscribe function
    - `reset()` always produces `{ countries: [], tiers: [], dateRange: null }`
    - Toggle is self-inverse: toggling a value twice returns to original state
    - _Requirements: 9.1, 9.2, 9.3, 9.7, 9.8_

  - [x]* 2.2 Write property tests for filter state
    - **Property 5: Filter toggle is self-inverse**
    - **Property 6: Filter reset produces canonical empty state**
    - **Validates: Requirements 9.7, 4.7, 4.8, 9.3**

  - [x] 2.3 Implement filter application logic (`src/filters.js`)
    - Implement `applyFilters(dataset, state, filterDimensions)` — filters rows by country/tier/dateRange
    - Union within dimension (OR), intersection across dimensions (AND)
    - Empty filter array means no constraint for that dimension
    - Return full dataset when all filters are empty
    - _Requirements: 9.8, 9.9_

  - [x]* 2.4 Write property tests for filter application
    - **Property 7: Filter application — union within dimension, intersection across**
    - **Validates: Requirements 9.8**

  - [x] 2.5 Implement tab router (`src/router.js`)
    - Implement `TabRouter` with `init()`, `switchTo(tabId)`, `onHashChange()`
    - Support six tab identifiers: executive, revenue, listening, content, segments, fraud
    - Sync active tab with URL hash (`#executive`, `#revenue`, etc.)
    - Tab switch does not modify GlobalFilterState
    - Default to `executive` tab on load when no hash present
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6_

  - [x]* 2.6 Write property tests for tab router
    - **Property 8: Tab identifier ↔ URL hash round-trip**
    - **Property 11: Tab switch preserves filter state**
    - **Validates: Requirements 2.5, 2.6, 2.4**

- [x] 3. Checkpoint - Core utilities verified
  - Ensure all tests pass, ask the user if questions arise.

- [x] 4. Implement UI components
  - [x] 4.1 Implement filter bar component (`src/components/filterBar.js`)
    - Render country multi-select, tier multi-select, and date-range picker controls
    - Render one Filter_Chip per active filter value with remove affordance
    - Render "Reset filters" control that calls `state.reset()`
    - Subscribe to GlobalFilterState and update chips on change
    - Sticky positioning visible across all tabs
    - _Requirements: 9.1, 9.2, 9.3, 9.4_

  - [~]* 4.2 Write property test for filter chip count
    - **Property 10: Filter chip count equals active filter values**
    - **Validates: Requirements 9.4**

  - [x] 4.3 Implement KPI tile component (`src/components/kpiTile.js`)
    - Implement `renderKPITile(container, config)` accepting label, value, format, trend, caption
    - Support format types: currency, percent, compact, raw
    - Render trend indicator (up/down/flat) with direction label
    - Use formatters for value display
    - _Requirements: 3.1_

  - [x] 4.4 Implement sortable table component (`src/components/table.js`)
    - Implement sortable table with column headers, click-to-sort, and formatted cell values
    - Support numeric and string column sorting
    - Use formatters for cell rendering
    - _Requirements: 4.6, 6.1, 6.2, 8.8_

  - [x] 4.5 Implement chart base wrapper (`src/charts/base.js`)
    - Implement `BaseChart` with `init(config)`, `render()`, `onFilterChange(state)`, `dispose()`
    - Wrap ECharts instances with error handling: catch exceptions, log to console, show placeholder
    - Show empty state "Data not available" when dataset key missing
    - Show "No data for current filter selection" when filtered result is empty
    - Show "not filtered" indicator for unfilterable charts when filters are active
    - Include Why_This_Matters_Tooltip via info icon in chart header
    - Handle responsive resize with debounce (250 ms)
    - _Requirements: 1.7, 9.6, 9.9, 10.2, 10.3, 12.3, 12.5, 15.2, 15.3, 15.5_

  - [~]* 4.6 Write property test for chart error isolation
    - **Property 12: Chart error isolation**
    - **Validates: Requirements 12.3, 15.5**

- [x] 5. Implement tab renderers - Executive and Revenue
  - [x] 5.1 Implement Executive Overview tab (`src/charts/executive.js`)
    - Render KPI tiles: Current MRR, ARPU, Total Listening Hours, Skip Rate, Fraud-Flagged User Share, MRR At Risk
    - Render cumulative MRR line chart (2021-01 to 2024-12) from `mrr_decomposition`
    - Render Health Scorecard grid with threshold classifier (green/amber/red)
    - Implement threshold logic: Fraud Risk (>25% red, 10-25% amber, <10% green), Retention (≥85% green, 70-85% amber, <70% red)
    - Render Top-3-Findings and Top-3-Recommendations from narratives
    - Show "Filters active" advisory when GlobalFilterState has active filters
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7_

  - [x]* 5.2 Write property test for health scorecard threshold classifier
    - **Property 9: Health scorecard threshold classifier**
    - **Validates: Requirements 3.5, 3.6**

  - [x] 5.3 Implement Revenue & Subscriptions tab (`src/charts/revenue.js`)
    - Render MRR decomposition stacked bar chart (net_new, expansion, contraction, churned) with cumulative MRR overlay line
    - Render revenue-by-tier donut chart with session share, revenue share, ARPU
    - Render revenue-by-country horizontal bar chart with click-to-filter
    - Render cohort retention heatmap (signup-month × retention windows)
    - Render monthly churn leaderboard table (last 12 months)
    - Wire click events: country bar → toggleCountry, tier segment → toggleTier
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8_

- [x] 6. Implement tab renderers - Listening and Content
  - [x] 6.1 Implement Listening Behaviour tab (`src/charts/listening.js`)
    - Render hour-of-day bar chart with session share, avg duration, skip rate
    - Visually emphasize 3–5 AM range with contrast color
    - Render day-of-week bar chart with session share, duration, skip rate
    - Render monthly listening trend line chart (48 months, sessions + avg duration)
    - Render skip-rate-by-genre horizontal bar chart
    - Render pre-churn leading indicator comparison chart (pre-churn vs baseline)
    - Render engagement-by-tier summary table
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7_

  - [x] 6.2 Implement Content & Catalogue tab (`src/charts/content.js`)
    - Render top-20 artist leaderboard table (plays, revenue, listeners, skip rate)
    - Render top-20 track leaderboard table
    - Render genre performance horizontal bar chart with click-to-filter
    - Render algo vs non-algo comparison chart (plays/track, skip rate, discovery rate)
    - Render genre × country over-index heatmap (diverging color scale centered at 1.0) with click-to-filter
    - Render playlist performance chart (public vs private)
    - Render track-release-year performance line chart
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7, 6.8_

- [x] 7. Implement tab renderers - Segments and Fraud
  - [x] 7.1 Implement User Segments tab (`src/charts/segments.js`)
    - Render cohort retention triangle chart
    - Render tier-by-country stacked bar chart
    - Render tier-by-age stacked bar chart
    - Render LTV comparison chart with segment-type selector (tier/country/age)
    - Render heavy-free vs light-free conversion panel from `free_conversion`
    - Render tier-migration Sankey chart from `tier_migration_matrix`
    - Render churn-by-engagement-quartile chart with caveat note about fraud confounding
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 7.7_

  - [x] 7.2 Implement Fraud & Risk tab (`src/charts/fraud.js`)
    - Render fraud-vs-non-fraud behavioural comparison chart
    - Render hourly fraud concentration heat-strip (hours 0–23)
    - Render fraud-by-country bar chart
    - Render fraud-by-tier and fraud-by-age side-by-side panel
    - Render device-fraud risk chart (ranked by fraud share)
    - Render revenue-at-risk panel (session revenue share, MRR share, dollar amount)
    - Render 3–5 AM heuristic validation callout block
    - Conditionally render suspicious users table if `user_suspicious_flags` available
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 8.8_

- [x] 8. Checkpoint - All tabs implemented
  - Ensure all tests pass, ask the user if questions arise.

- [x] 9. Implement build script and narrative layer
  - [x] 9.1 Implement build script (`dashboard/build.py`)
    - Read all CSV files from `analysis/outputs/` and convert to arrays of typed row objects
    - Read all JSON files from `analysis/outputs/` and preserve as-is
    - Parse `analysis/findings.md` into keyed narrative blocks (`_narratives` object)
    - Validate all required files exist; fail build with non-zero exit code if missing
    - Concatenate all `src/` JS modules into template HTML
    - Emit `window.DASHBOARD_DATA` with build manifest comment (filenames + row counts)
    - Write final `dashboard/index.html`
    - Support configurable output path via CLI argument
    - Emit summary to stdout (datasets, row counts, total size)
    - Ensure deterministic output for unchanged inputs (excluding timestamp comment)
    - Require only Python ≥ 3.10 with no external dependencies
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.8, 1.9, 14.1, 14.2, 14.3, 14.4, 14.6_

  - [x] 9.2 Implement narrative annotations in tabs
    - Add headline + 1-3 sentence summary block at top of each tab from `_narratives`
    - Wire Why_This_Matters_Tooltip content for each chart
    - Display Top-3-Findings and Top-3-Recommendations verbatim on Executive tab
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5_

- [x] 10. Implement visual design and app initialization
  - [x] 10.1 Implement visual theme and styling in template HTML
    - Apply dark background (`#0a0a0a` to `#121212`) as primary surface
    - Apply lime-green accent (`#1DB954`) for emphasis and positive states
    - Define categorical palette (6+ muted hues) for chart series
    - Use sans-serif font stack (single family)
    - Ensure correct rendering on 1280px–1920px viewports without horizontal scroll
    - Consistent chart padding, axis labeling, and legend placement
    - Rotate/truncate axis labels when > 15 categorical values
    - Provide text labels alongside color-only indicators for accessibility
    - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5, 11.6, 11.7, 11.8_

  - [x] 10.2 Implement app initialization (`src/app.js`)
    - Check for `window.DASHBOARD_DATA` presence; show error banner if missing
    - Initialize FilterStateManager
    - Initialize TabRouter with all six tabs
    - Initialize FilterBar component
    - Wire filter state subscriptions to all chart renderers
    - Activate default tab (executive) or hash-specified tab
    - Ensure initial load + render completes within 2 seconds target
    - _Requirements: 2.2, 2.6, 12.1, 15.1_

- [x] 11. Integration wiring and final assembly
  - [x] 11.1 Wire cross-chart interactivity
    - Connect click events on country/tier/genre/age elements to GlobalFilterState toggles
    - Ensure filter changes trigger re-render of all filterable charts within 300 ms
    - Ensure unfilterable charts show "not filtered" indicator when filters active
    - Wire tab switch to preserve filter state
    - _Requirements: 4.7, 4.8, 6.8, 9.5, 9.6, 9.7, 9.8, 2.4, 2.7, 12.2_

  - [x] 11.2 Implement column schemas (`dashboard/schemas.js`)
    - Define column type schemas for all CSV datasets referenced in the design
    - Map column names to types (number, boolean, date, string) per data dictionary
    - _Requirements: 13.5_

  - [~]* 11.3 Write integration tests
    - Test build script produces valid HTML with expected DASHBOARD_DATA keys
    - Test all six tabs render expected chart containers
    - Test KPI tiles display correct values from headline_numbers
    - Test filter bar chips appear/disappear on state change
    - Test empty states render for missing data
    - _Requirements: 1.7, 2.1, 3.1, 9.4, 15.2_

- [x] 12. Final checkpoint - Full integration verified
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
- Property tests validate universal correctness properties from the design document
- Unit tests validate specific examples and edge cases
- The build script (`build.py`) is the only Python component; all frontend code is vanilla JavaScript
- All third-party libraries (ECharts, Tailwind, Papa Parse) are loaded via CDN — no bundler needed
- The final output is a single `dashboard/index.html` file that works offline via `file://` protocol

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2", "1.4"] },
    { "id": 2, "tasks": ["1.3", "1.5", "2.1"] },
    { "id": 3, "tasks": ["2.2", "2.3", "2.5"] },
    { "id": 4, "tasks": ["2.4", "2.6", "4.1", "4.3", "4.4"] },
    { "id": 5, "tasks": ["4.2", "4.5"] },
    { "id": 6, "tasks": ["4.6", "5.1", "5.3"] },
    { "id": 7, "tasks": ["5.2", "6.1", "6.2"] },
    { "id": 8, "tasks": ["7.1", "7.2"] },
    { "id": 9, "tasks": ["9.1", "9.2"] },
    { "id": 10, "tasks": ["10.1", "10.2", "11.2"] },
    { "id": 11, "tasks": ["11.1"] },
    { "id": 12, "tasks": ["11.3"] }
  ]
}
```

## Status and deviations (2026-12-19, React version)

Legend: `[x]` done, `[~]` partly done (see note), `[ ]` not done.

- **Partly done (`[~]`)**
  - 1.3 / 1.5: formatters and the row parser are covered by ported example tests; no fast-check properties for them.
  - 4.2 / 4.6: chip count and chart error isolation are tested as examples (`computeChipCount` property-free, `ChartCard` with a throwing `build`), not as fast-check properties.
  - 11.3: render tests cover six tabs, KPI values, empty states, filter chips and hash sync (`src/App.test.tsx`); there is no test of `scripts/build-data.mjs` itself, only of its findings parser (`src/lib/findings.test.ts`).
- **Properties covered with fast-check:** 5 (toggle self-inverse), 6 (reset), 7 (union/intersection), 8 (hash round-trip), 9 (health classifiers). Property 11 (tab switch keeps filters) is an example test.
- **Data vs design.md:** real column names are used. Examples: `signup_quarter` (e.g. `2021Q1`, not `signup_cohort`), `hourly_fraud` has `non_fraud`/`fraud`/`total` (not `*_sessions`), the migration matrix is wide (`from_tier` plus one column per target tier and an `All` margin), `upgrade_paths`/`downgrade_paths` carry `avg_mrr_change`, `tier_by_country` has an unnamed first column (renamed to `country_name`, with `country_code` added so the country filter applies). `monthly_churn` skips months without churn (47 rows).
- **Per-user datasets are not in the app** (`user_suspicious_flags`, `ltv_per_user`, `user_engagement_stats`). 8.8 "suspicious users table" is replaced by an aggregate red-flag table (`red_flag_summary`, derived in `build-data.mjs` from the flags file: users flagged, fraud-labelled, precision).
- **Health scorecard:** the requirements define thresholds only for Fraud risk and Retention. Growth (YoY cumulative MRR: >=20% green, 0-20% amber, <0 red), Engagement (skip rate: <15% green, 15-25% amber, >25% red) and Content (discovery rate: >=10% green, 5-10% amber, <5% red) are chosen here. Retention uses the mean 90-day retention over cohorts that have a value.
- **Genre click-to-filter (6.3) is not wired:** the global filter has no genre dimension. Country (bars, heatmap cells) and tier (donut) click-to-filter are wired. Clickable charts dim unselected items instead of dropping them, so the selection can be changed from the chart.
- **Sankey (7.6):** excludes the `All` margins and same-tier events (retention/signup rows), so only real tier changes are drawn.
- **Paid share (4.4):** computed as `paying_users` (`mrr_by_country`) over users with sessions (`revenue_by_country`); the findings report quotes slightly different paid-share figures.
- **Output is `dist/` (multi-file static site), not a single HTML file** (1.1, 14.x). It needs a web server or `vite preview`; `file://` works only because assets use relative paths and module scripts, which some browsers block on `file://`.
- **Fonts** load from Google Fonts, as on the gallery site; charts and scripts have no CDN dependency.
