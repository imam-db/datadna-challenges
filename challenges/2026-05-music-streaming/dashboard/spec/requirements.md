# Requirements Document

## Introduction

The Streaming Analytics Dashboard is an interactive, single-page HTML application that delivers Phase 2 of a music streaming analytics engagement. Phase 1 produced a written findings report and ~51 pre-computed aggregation files (CSV + JSON) spanning 4 years of operational data across 10 markets. The dashboard presents that analytical story visually and interactively, organized into six tabs, so a lead analyst can walk stakeholders from headline KPIs through supporting evidence to actionable recommendations.

The application is packaged as a self-contained HTML file with all aggregated data inlined at build time, so it runs offline with zero setup (double-click to open). Visualizations use ECharts, layout uses Tailwind CSS via CDN, and the visual aesthetic is Spotify-inspired — near-black surface, lime-green accent, muted multi-hue categorical palette. Global filters for country, tier, and date range apply on a best-effort basis across tabs, and clicks on entities (country, tier, genre, age group) drive global filter updates with a visible filter-chip bar and a clear reset control.

## Glossary

- **Dashboard**: The single-page HTML + JavaScript application described by this document.
- **Build_Script**: A developer-run Python script that reads files from `analysis/outputs/` and emits a JavaScript data module inlined into the final HTML.
- **Data_Module**: A JavaScript object bound to `window.DASHBOARD_DATA` that contains every pre-computed aggregation keyed by source filename (without extension).
- **Tab**: One of six top-level views in the Dashboard — Executive Overview, Revenue & Subscriptions, Listening Behaviour, Content & Catalogue, User Segments, Fraud & Risk.
- **Chart**: A single ECharts instance rendered inside a Tab.
- **KPI_Tile**: A compact card showing one scalar metric (e.g., Current MRR) with optional trend indicator and narrative caption.
- **Filter_Bar**: A persistent horizontal bar that holds the active global filters (country, tier, date range) and a reset control, visible on every Tab.
- **Filter_Chip**: A removable pill inside the Filter_Bar representing one active filter value.
- **Global_Filter_State**: The in-memory object `{ countries: string[], tiers: string[], dateRange: [start, end] }` that any Chart or KPI_Tile subscribes to.
- **Filterable_Chart**: A Chart whose underlying aggregation contains the filter dimension and therefore honors the active Global_Filter_State.
- **Unfilterable_Chart**: A Chart whose underlying aggregation was rolled up without the filter dimension and cannot honor an active filter without raw data.
- **Narrative_Annotation**: A short textual block (headline + 1–3 sentences) placed next to a Chart, sourced from `findings.md`.
- **Why_This_Matters_Tooltip**: A tooltip triggered by an info icon on every Chart that explains the business interpretation of the visualization.
- **Formatter**: A pure JavaScript function that formats a raw numeric or date value into a display string (currency, percent, compact number, date).
- **CSV_Row_Parser**: A pure JavaScript function that converts one Papa Parse row object into a typed record (numbers coerced, booleans coerced, dates parsed).
- **Over_Index**: A ratio `(share_within_segment / share_in_baseline)` where values > 1 mean the segment consumes more of that category than the baseline average.
- **Heavy_Free_User**: A Free-tier user in the top 25% of session count (≥ 97 sessions), per `free_conversion.json`.
- **Pre_Churn_Window**: The 90-day window before a churn event, used for the leading-indicator chart.
- **Fraud_Flagged_User**: A user with `dim_user.is_fraud_cluster = true`.

## Requirements

### Requirement 1: Self-Contained Packaging and Data Ingestion

**User Story:** As an analyst sharing the dashboard with stakeholders, I want the dashboard to open by double-clicking a single HTML file, so that no one needs a local web server, Python, or internet access to explore the findings.

#### Acceptance Criteria

1. THE Build_Script SHALL read every file in `analysis/outputs/` and emit a single JavaScript object assigned to `window.DASHBOARD_DATA` inlined into the output HTML.
2. THE Build_Script SHALL key each dataset in Data_Module by its source filename without extension (e.g., `headline_numbers`, `mrr_decomposition`, `genre_country_overindex`).
3. THE Build_Script SHALL convert each CSV file into an array of row objects with numeric, boolean, and date columns coerced to their native JavaScript types.
4. THE Build_Script SHALL preserve JSON files as-is in Data_Module without re-shaping their structure.
5. THE Dashboard SHALL function fully when opened via the `file://` protocol with no network access.
6. THE Dashboard SHALL load all third-party assets (ECharts, Tailwind, Papa Parse) from CDN URLs referenced in the HTML head.
7. WHEN an entry in Data_Module is missing at runtime, THE Dashboard SHALL render the affected Chart as an empty-state placeholder with the text "Data not available" instead of throwing.
8. THE Build_Script SHALL emit a build manifest listing every included filename and its row count as a JavaScript comment above the Data_Module assignment.
9. WHEN the Build_Script is re-run after the analysis outputs change, THE Build_Script SHALL regenerate the HTML deterministically so that two runs over unchanged inputs produce byte-identical output (excluding a timestamp comment).

### Requirement 2: Single-Page Tab Navigation

**User Story:** As an analyst presenting the report, I want to switch between six analytical views without a page reload, so that my narrative flows and filter state persists.

#### Acceptance Criteria

1. THE Dashboard SHALL present exactly six Tabs in this order: Executive Overview, Revenue & Subscriptions, Listening Behaviour, Content & Catalogue, User Segments, Fraud & Risk.
2. WHEN the Dashboard first loads, THE Dashboard SHALL activate the Executive Overview Tab.
3. WHEN a user clicks a Tab label, THE Dashboard SHALL show that Tab's content and hide all other Tabs without navigating the browser.
4. WHEN a user switches Tabs, THE Dashboard SHALL preserve Global_Filter_State across the transition.
5. THE Dashboard SHALL reflect the active Tab in the URL hash (e.g., `#executive`) so that reloading the page or sharing the URL returns to the same Tab.
6. WHEN the URL hash on page load references a known Tab identifier, THE Dashboard SHALL activate that Tab instead of the default.
7. THE Dashboard SHALL complete a Tab switch and render all newly visible Charts within 300 ms on a modern laptop browser for the dataset described in `docs/DATA_DICTIONARY.md`.

### Requirement 3: Executive Overview Tab

**User Story:** As an executive stakeholder, I want a one-glance view of the platform's health and the three most important findings, so that I understand the situation before diving into detail.

#### Acceptance Criteria

1. THE Executive_Overview_Tab SHALL render KPI_Tiles for Current MRR, ARPU, Total Listening Hours, Skip Rate, Fraud-Flagged User Share, and MRR At Risk from Fraud, sourced from `headline_numbers.json` and `fraud_impact.json`.
2. THE Executive_Overview_Tab SHALL render a cumulative MRR line chart spanning 2021-01 through 2024-12 sourced from `mrr_decomposition.csv`.
3. THE Executive_Overview_Tab SHALL render a "Health Scorecard" grid with five entries: Revenue Growth, Retention, Engagement, Content Health, Fraud Risk, each with a qualitative status indicator (green / amber / red) derived from thresholds defined in this document.
4. THE Executive_Overview_Tab SHALL render a Top-3-Findings section and a Top-3-Recommendations section with text sourced verbatim from the "Top 3 Findings" and "Top 3 Recommendations" sections of `findings.md`.
5. THE Health_Scorecard SHALL assign Fraud Risk status as red WHEN fraud-flagged user share exceeds 25%, amber WHEN between 10% and 25%, and green WHEN below 10%.
6. THE Health_Scorecard SHALL assign Retention status as green WHEN 90-day cohort retention is at least 85%, amber WHEN between 70% and 85%, and red WHEN below 70%.
7. WHEN Global_Filter_State has any active filter, THE Executive_Overview_Tab SHALL display a "Filters active — headline KPIs reflect full dataset" advisory above the KPI_Tile row.

### Requirement 4: Revenue and Subscriptions Tab

**User Story:** As a revenue analyst, I want to see MRR decomposition, churn behavior, cohort retention, and geographic revenue mix, so that I can explain where revenue is growing and where it is leaking.

#### Acceptance Criteria

1. THE Revenue_Tab SHALL render a monthly MRR decomposition stacked bar chart with categories net_new, expansion, contraction, churned, sourced from `mrr_decomposition.csv`.
2. THE Revenue_Tab SHALL render a cumulative MRR overlay line on the MRR decomposition chart using the `cumulative_mrr` column.
3. THE Revenue_Tab SHALL render a revenue-by-tier donut chart sourced from `revenue_by_tier.csv` showing session share, revenue share, and ARPU per tier.
4. THE Revenue_Tab SHALL render a revenue-by-country choropleth-style horizontal bar chart sourced from `revenue_by_country.csv` showing MRR, paid share, and revenue share.
5. THE Revenue_Tab SHALL render a cohort retention heatmap sourced from `cohort_retention.csv` with signup-month cohorts on the Y axis and 30/90/180/365/730-day retention percentages on the X axis.
6. THE Revenue_Tab SHALL render a churn leaderboard table sourced from `monthly_churn.csv` with the last 12 months of churn events and dollar impact.
7. WHEN a user clicks a country bar in the revenue-by-country chart, THE Dashboard SHALL add that country to Global_Filter_State.
8. WHEN a user clicks a tier segment in the revenue-by-tier donut, THE Dashboard SHALL add that tier to Global_Filter_State.

### Requirement 5: Listening Behaviour Tab

**User Story:** As a product analyst, I want temporal and engagement patterns visible in one place, so that I can see when users listen, how skip behavior varies, and where pre-churn signal emerges.

#### Acceptance Criteria

1. THE Listening_Tab SHALL render an hour-of-day bar chart sourced from `hourly_patterns.csv` showing session share, average duration, and skip rate.
2. THE Listening_Tab SHALL render a day-of-week bar chart sourced from `daily_patterns.csv` showing session share, duration, and skip rate.
3. THE Listening_Tab SHALL render a monthly listening trend line chart sourced from `monthly_trends.csv` showing total sessions and average duration over 48 months.
4. THE Listening_Tab SHALL render a skip-rate-by-genre horizontal bar chart sourced from `skip_by_genre.csv`.
5. THE Listening_Tab SHALL render a pre-churn leading indicator comparison chart sourced from `pre_churn_behavior.json`, with duration and skip rate for the 0–90 day pre-churn window versus the non-churn baseline.
6. THE Listening_Tab SHALL render an engagement-by-tier summary table sourced from `engagement_by_tier.csv` showing sessions per user, hours per user, and skip rate per tier.
7. WHEN the hour-of-day chart is rendered, THE Listening_Tab SHALL visually emphasize the 3–5 AM range using a contrast color defined in the visual design requirement.

### Requirement 6: Content and Catalogue Tab

**User Story:** As a content strategist, I want to understand which artists, tracks, genres, and playlists drive engagement, how algorithmic recommendations perform, and where genre-country affinities lie, so that I can prioritize catalogue investment.

#### Acceptance Criteria

1. THE Content_Tab SHALL render a top-20 artist leaderboard table sourced from `artist_performance.csv` showing plays, revenue, listeners, and skip rate.
2. THE Content_Tab SHALL render a top-20 track leaderboard table sourced from `track_performance.csv`.
3. THE Content_Tab SHALL render a genre performance horizontal bar chart sourced from `genre_performance.csv` showing plays and revenue per genre.
4. THE Content_Tab SHALL render an algorithmic-vs-non-algorithmic comparison chart sourced from `algo_vs_nonalgo.csv` comparing plays per track, skip rate, and discovery rate.
5. THE Content_Tab SHALL render a genre × country over-index heatmap sourced from `genre_country_overindex.json` with a diverging color scale centered at 1.0.
6. THE Content_Tab SHALL render a playlist-performance summary chart sourced from `playlist_performance.csv` contrasting public and private playlists on plays, listeners, and skip rate.
7. THE Content_Tab SHALL render a track-release-year performance line chart sourced from `track_release_year_perf.csv` with plays and skip rate by release year.
8. WHEN a user clicks a genre bar in the genre performance chart or a cell in the genre × country heatmap, THE Dashboard SHALL add that genre to Global_Filter_State.

### Requirement 7: User Segments Tab

**User Story:** As a growth analyst, I want to see how users cluster by tier, country, age, and engagement, and understand heavy-free-user conversion, so that I can prioritize acquisition and upsell targeting.

#### Acceptance Criteria

1. THE Segments_Tab SHALL render a cohort retention triangle chart sourced from `cohort_retention.csv` with signup-month cohorts against retention windows.
2. THE Segments_Tab SHALL render a tier-by-country stacked bar chart sourced from `tier_by_country.csv` showing tier distribution within each country.
3. THE Segments_Tab SHALL render a tier-by-age stacked bar chart sourced from `tier_by_age.csv`.
4. THE Segments_Tab SHALL render an LTV comparison chart sourced from `ltv_by_tier.csv`, `ltv_by_country.csv`, and `ltv_by_age.csv` with a segment-type selector.
5. THE Segments_Tab SHALL render a heavy-free vs light-free conversion panel sourced from `free_conversion.json` showing conversion rate, user count, and upgrade count per bucket.
6. THE Segments_Tab SHALL render a tier-migration Sankey chart sourced from `tier_migration_matrix.csv` showing flows between from_tier and to_tier.
7. THE Segments_Tab SHALL render a churn-by-engagement-quartile chart sourced from `churn_by_engagement.csv` with an accompanying caveat note that the signal is confounded by the fraud base.

### Requirement 8: Fraud and Risk Tab

**User Story:** As a trust-and-safety analyst, I want the fraud signature, hourly pattern, device risk, and revenue-at-risk laid out explicitly, so that I can communicate the scope and impact of the bot population to leadership.

#### Acceptance Criteria

1. THE Fraud_Tab SHALL render a fraud-vs-non-fraud behavioural comparison chart sourced from `fraud_behavior_comparison.csv` comparing sessions per user, average duration, skip rate, and discovery rate.
2. THE Fraud_Tab SHALL render an hourly fraud concentration heat-strip sourced from `hourly_fraud.csv` showing fraud share of sessions for each hour 0–23.
3. THE Fraud_Tab SHALL render a fraud-by-country bar chart sourced from `fraud_by_country.csv`.
4. THE Fraud_Tab SHALL render a fraud-by-tier and fraud-by-age side-by-side panel sourced from `fraud_by_tier.csv` and `fraud_by_age.csv`.
5. THE Fraud_Tab SHALL render a device-fraud risk chart sourced from `device_fraud.csv` ranking device types by fraud share.
6. THE Fraud_Tab SHALL render a revenue-at-risk panel sourced from `fraud_impact.json` showing session revenue share from fraud, MRR share from fraud, and the dollar amount of MRR at risk.
7. THE Fraud_Tab SHALL include a callout block reporting the heuristic-validation finding from `findings.md`: "31 users with > 50% of sessions in 3–5 AM window are all labeled fraud (100% precision)".
8. WHERE `user_suspicious_flags.csv` is available in Data_Module, THE Fraud_Tab SHALL render a top-suspicious-users table showing user_id, country, tier, session count, and suspicion score.

### Requirement 9: Global Filter Bar and Cross-Chart Interactivity

**User Story:** As an analyst exploring the data, I want to set country, tier, and date-range filters once and see every filterable chart respond, and I want clicking on entities to act as filters, so that my exploration flows without constant re-configuration.

#### Acceptance Criteria

1. THE Filter_Bar SHALL be visible and sticky across all six Tabs.
2. THE Filter_Bar SHALL expose three filter controls: country multi-select, tier multi-select, and date-range picker.
3. THE Filter_Bar SHALL include a "Reset filters" control that clears all entries in Global_Filter_State.
4. THE Filter_Bar SHALL display one Filter_Chip per active filter value with an affordance to remove that single value.
5. WHEN Global_Filter_State changes, THE Dashboard SHALL re-render every Filterable_Chart within 300 ms on a modern laptop browser.
6. WHEN a Chart is an Unfilterable_Chart and Global_Filter_State has a non-empty value for any filter the Chart cannot honor, THE Dashboard SHALL display a subtle "not filtered" indicator in the Chart header.
7. WHEN a user clicks a country element, tier element, genre element, or age-group element in any Chart, THE Dashboard SHALL toggle that value in the corresponding Global_Filter_State array.
8. WHEN Global_Filter_State contains more than one value for the same dimension, THE Dashboard SHALL treat them as a union (OR) within that dimension and as an intersection (AND) across dimensions.
9. IF a Chart's underlying dataset after filtering becomes empty, THEN THE Chart SHALL render an empty-state message "No data for current filter selection".

### Requirement 10: Narrative Layer

**User Story:** As a reader of the dashboard, I want short narrative annotations next to charts explaining the business interpretation and a "why this matters" tooltip on each chart, so that I can understand each finding without hunting through the source report.

#### Acceptance Criteria

1. Each Tab SHALL include a headline and a 1-to-3-sentence summary block at the top sourced from the corresponding section of `findings.md`.
2. Each Chart SHALL display a Why_This_Matters_Tooltip reachable via an info icon in the Chart header.
3. THE Why_This_Matters_Tooltip SHALL contain a plain-language business interpretation of the Chart, sourced from `findings.md` or written specifically for the Chart.
4. THE Executive_Overview_Tab SHALL display the Top 3 Findings and Top 3 Recommendations blocks verbatim from the "Top 3 Findings" and "Top 3 Recommendations" subsections of `findings.md`.
5. WHEN `findings.md` is updated, THE Build_Script SHALL re-ingest narrative annotations into the Data_Module so that the Dashboard reflects the latest text without manual code edits.

### Requirement 11: Visual Design and Aesthetic

**User Story:** As a presenter, I want the dashboard to look polished and data-dense in a Spotify-inspired dark aesthetic, so that it reads well during a live presentation on a laptop screen.

#### Acceptance Criteria

1. THE Dashboard SHALL use a near-black background (target `#0a0a0a` to `#121212`) as the primary surface color.
2. THE Dashboard SHALL use a lime-green accent (target `#1DB954` or adjacent) for primary emphasis and positive states.
3. THE Dashboard SHALL use a categorical palette of at least six muted distinguishable hues for series colors, chosen for legibility on dark background.
4. THE Dashboard SHALL use a sans-serif font stack with a single family across all UI text.
5. THE Dashboard SHALL render correctly on viewports between 1280 px and 1920 px wide without horizontal scrolling of the main content area.
6. THE Dashboard SHALL use consistent chart padding, axis labeling, and legend placement across all Charts within a Tab.
7. WHEN a Chart has more than 15 categorical values on one axis, THE Chart SHALL rotate axis labels or truncate to preserve legibility.
8. WHERE color alone would convey meaning, THE Dashboard SHALL also provide a text label or icon to support accessibility.

### Requirement 12: Performance and Reliability

**User Story:** As a presenter demonstrating the dashboard live, I want it to open fast and remain responsive during interaction, so that the audience's attention stays on the findings, not the software.

#### Acceptance Criteria

1. THE Dashboard SHALL complete initial load, parse the inlined Data_Module, and render the Executive Overview Tab within 2 seconds on a modern laptop browser opening the file from disk.
2. THE Dashboard SHALL complete a Global_Filter_State change rerender within 300 ms on the same environment.
3. IF a Chart fails to render due to malformed data, THEN THE Dashboard SHALL log the failure to the browser console and render an empty-state placeholder for that Chart without affecting other Charts.
4. THE Dashboard SHALL keep the inlined Data_Module size under 5 MB minified to stay within single-file distribution norms.
5. WHEN a user resizes the browser window, THE Dashboard SHALL debounce and re-lay out Charts within 250 ms of the resize settling.

### Requirement 13: Formatters and Data Utility Functions

**User Story:** As a developer maintaining the dashboard, I want a small, well-tested set of pure utility functions for formatting and CSV row parsing, so that every chart and KPI renders consistent, correctly-typed values and I can verify them with property-based tests.

#### Acceptance Criteria

1. THE Dashboard SHALL expose a `formatCurrency(value, options)` Formatter that accepts a finite number and returns a USD-formatted string with sign handling for negatives and configurable digit precision.
2. THE Dashboard SHALL expose a `formatPercent(value, options)` Formatter that accepts a number in the 0–1 range or 0–100 range (configurable) and returns a percent string.
3. THE Dashboard SHALL expose a `formatCompactNumber(value)` Formatter that returns compact strings (e.g., `1.2K`, `3.4M`) for values with absolute magnitude ≥ 1000 and regular strings otherwise.
4. THE Dashboard SHALL expose a `formatDate(isoString, granularity)` Formatter supporting `day`, `month`, and `year` granularities.
5. THE Dashboard SHALL expose a `parseCsvRow(row, schema)` CSV_Row_Parser that coerces columns to `number`, `boolean`, or `date` based on a schema object.
6. IF `formatCurrency`, `formatPercent`, `formatCompactNumber`, or `formatDate` receives a non-finite number (NaN, Infinity), THEN THE Formatter SHALL return the string `"—"` without throwing.
7. IF `parseCsvRow` receives a column value that cannot be coerced to its declared type, THEN the CSV_Row_Parser SHALL return `null` for that column and record a parse-error entry on an optional `_errors` array on the returned record without throwing.
8. THE `formatCurrency`, `formatPercent`, and `formatCompactNumber` Formatters SHALL be idempotent when composed with the inverse numeric parser (i.e., `parseFormatted(format(x)) ≈ x` within documented precision) for the value range each function supports.
9. THE `parseCsvRow` CSV_Row_Parser SHALL be idempotent in the sense that calling it on an already-parsed record with the same schema returns an equivalent record.
10. THE Formatters and CSV_Row_Parser SHALL be pure functions with no reliance on global state beyond the current user's browser locale, which SHALL be passed explicitly when locale affects output.

### Requirement 14: Build Script and Source Layout

**User Story:** As a developer iterating on the dashboard, I want a simple repeatable build so I can regenerate the standalone HTML whenever analysis outputs or narrative text changes.

#### Acceptance Criteria

1. THE Build_Script SHALL be invokable with a single command from the repository root and require only Python ≥ 3.10 as a runtime dependency.
2. THE Build_Script SHALL read from `analysis/outputs/` and `analysis/findings.md`, and write the final HTML to a configurable output path (default `dashboard/index.html`).
3. THE source layout SHALL separate application code (HTML, CSS, JS templates) from data so that updating analysis outputs does not require editing application source.
4. THE Build_Script SHALL include a build-time validation step that fails the build WHEN any file referenced by a Chart's source in the requirements is missing from `analysis/outputs/`.
5. WHEN the Build_Script is run with a `--watch` flag, THE Build_Script SHALL rebuild the HTML within 3 seconds of any change to `analysis/outputs/` or `analysis/findings.md`.
6. THE Build_Script SHALL emit a summary to stdout listing each included dataset, its row count, and the total inlined Data_Module size.

### Requirement 15: Error Handling and Empty States

**User Story:** As a user, when something goes wrong, I want the dashboard to stay usable and to tell me what's missing, so that a single bad dataset does not break the whole experience.

#### Acceptance Criteria

1. IF Data_Module is absent on page load, THEN THE Dashboard SHALL render a page-level error banner with the text "Dashboard data not loaded — please rebuild" and remain operational for navigation.
2. IF a specific dataset referenced by a Chart is missing from Data_Module, THEN THE Dashboard SHALL render that Chart as an empty-state placeholder with the name of the missing dataset and the other Charts SHALL render normally.
3. IF a Chart's dataset is present but contains zero rows after filtering, THEN THE Chart SHALL render the empty-state message "No data for current filter selection".
4. IF a Formatter receives an unexpected input, THEN the Formatter SHALL return the fallback string `"—"` as specified in Requirement 13.
5. WHEN an ECharts render call throws an exception, THE Dashboard SHALL catch the exception, log it to the console with the Chart identifier, and render the empty-state placeholder for that Chart.
