# Design Document: Streaming Analytics Dashboard

## Overview

The Streaming Analytics Dashboard is a self-contained, single-page HTML application that visualizes pre-computed music streaming analytics across six thematic tabs. It transforms ~51 aggregation files (CSV + JSON) produced in Phase 1 into an interactive, Spotify-inspired dark-themed dashboard that runs entirely offline from a `file://` URL.

### Key Design Decisions

1. **Static data inlining over runtime computation**: All analytics are pre-computed by Python scripts. The dashboard performs no heavy computation — only filtering, formatting, and rendering. This keeps the frontend simple and the file self-contained.

2. **ECharts for visualization**: ECharts provides a rich chart library with built-in dark themes, responsive resizing, and event handling — all needed for the interactive filter-on-click behavior.

3. **Build-time assembly**: A Python build script reads CSV/JSON outputs and `findings.md`, then injects them as a `window.DASHBOARD_DATA` object into an HTML template. This separates data from presentation code.

4. **Global filter state with pub/sub**: A lightweight in-memory state object with subscriber callbacks drives cross-chart interactivity without a framework dependency.

5. **No framework**: Vanilla JavaScript with Tailwind CSS utility classes. The application is small enough that a framework adds bundle weight without proportional benefit for a read-heavy dashboard.

### Technology Stack

| Layer | Technology | Rationale |
|-------|-----------|-----------|
| Layout & Styling | Tailwind CSS (CDN) | Utility-first, no build step, dark theme support |
| Charts | ECharts 5.x (CDN) | Rich chart types, dark theme, event system, responsive |
| CSV Parsing | Papa Parse (CDN) | Robust CSV parsing at build time (Python) and optional runtime fallback |
| Build Script | Python ≥ 3.10 | Already in the project toolchain; reads CSV/JSON natively |
| Template Engine | Python string.Template or Jinja2 | Injects data module into HTML shell |

## Architecture

### System Architecture Diagram

```mermaid
graph TD
    subgraph Build Time
        A[analysis/outputs/*.csv, *.json] --> B[Build Script - Python]
        C[analysis/findings.md] --> B
        D[dashboard/template.html] --> B
        B --> E[dashboard/index.html - Self-Contained]
    end

    subgraph Runtime - Browser
        E --> F[HTML Parser]
        F --> G[window.DASHBOARD_DATA]
        F --> H[App Initialization]
        H --> I[Tab Router]
        H --> J[Filter State Manager]
        I --> K[Tab Renderers]
        J --> K
        K --> L[ECharts Instances]
        K --> M[KPI Tiles]
        K --> N[Tables & Panels]
        L --> O[Click Events]
        O --> J
    end
```

### Data Flow

```mermaid
sequenceDiagram
    participant User
    participant TabRouter
    participant FilterState
    participant ChartRenderer
    participant ECharts

    User->>TabRouter: Click tab
    TabRouter->>ChartRenderer: Activate tab charts
    ChartRenderer->>FilterState: Get current filters
    FilterState-->>ChartRenderer: {countries, tiers, dateRange}
    ChartRenderer->>ECharts: setOption(filtered data)
    ECharts-->>User: Render visualization

    User->>ECharts: Click chart element
    ECharts->>FilterState: Toggle filter value
    FilterState->>ChartRenderer: Notify subscribers
    ChartRenderer->>ECharts: setOption(re-filtered data)
```

### Module Structure

```
dashboard/
├── template.html          # HTML shell with CDN links and JS placeholders
├── src/
│   ├── app.js             # Entry point, initialization
│   ├── state.js           # Global filter state + pub/sub
│   ├── router.js          # Tab navigation + URL hash sync
│   ├── formatters.js      # Pure formatting functions
│   ├── parsers.js         # CSV row parser + schema definitions
│   ├── filters.js         # Filter application logic
│   ├── charts/
│   │   ├── base.js        # Base chart wrapper (error handling, empty states)
│   │   ├── executive.js   # Executive Overview tab charts
│   │   ├── revenue.js     # Revenue & Subscriptions tab charts
│   │   ├── listening.js   # Listening Behaviour tab charts
│   │   ├── content.js     # Content & Catalogue tab charts
│   │   ├── segments.js    # User Segments tab charts
│   │   └── fraud.js       # Fraud & Risk tab charts
│   └── components/
│       ├── filterBar.js   # Filter bar UI + chip rendering
│       ├── kpiTile.js     # KPI tile component
│       └── table.js       # Sortable table component
├── build.py               # Build script
└── schemas.js             # Column type schemas for CSV parsing
```

At build time, `build.py` concatenates all `src/` modules into the template, producing a single `index.html`. No bundler is required.

## Components and Interfaces

### 1. Build Script (`build.py`)

**Responsibility**: Read all analysis outputs, convert to JavaScript, inject into HTML template.

```python
class BuildScript:
    def __init__(self, outputs_dir: str, findings_path: str, template_path: str, output_path: str):
        ...

    def read_csv(self, path: str) -> list[dict]:
        """Read CSV, coerce types based on column heuristics."""

    def read_json(self, path: str) -> dict | list:
        """Read JSON file as-is."""

    def build_data_module(self) -> str:
        """Assemble all datasets into a JS object literal string."""

    def extract_narratives(self, findings_md: str) -> dict:
        """Parse findings.md into keyed narrative blocks."""

    def validate_required_files(self, required: list[str]) -> None:
        """Fail build if any required file is missing."""

    def emit(self) -> None:
        """Write final index.html."""
```

**Interface contract**:
- Input: `analysis/outputs/` directory, `analysis/findings.md`, `dashboard/template.html`
- Output: `dashboard/index.html` (default, configurable via CLI arg)
- Exit code 0 on success, non-zero on validation failure
- Stdout: summary table of included datasets + total size

### 2. Filter State Manager (`state.js`)

**Responsibility**: Hold global filter state, notify subscribers on change.

```typescript
interface GlobalFilterState {
  countries: string[];   // ISO country names, empty = all
  tiers: string[];       // "Free" | "Premium" | "Family", empty = all
  dateRange: [string, string] | null;  // [start, end] ISO dates, null = full range
}

interface FilterStateManager {
  getState(): GlobalFilterState;
  setCountries(countries: string[]): void;
  toggleCountry(country: string): void;
  setTiers(tiers: string[]): void;
  toggleTier(tier: string): void;
  setDateRange(start: string, end: string): void;
  reset(): void;
  subscribe(callback: (state: GlobalFilterState) => void): () => void;
}
```

### 3. Tab Router (`router.js`)

**Responsibility**: Manage tab visibility, sync with URL hash.

```typescript
interface TabRouter {
  tabs: Map<string, { id: string; label: string; render: () => void }>;
  activeTab: string;
  init(): void;
  switchTo(tabId: string): void;
  onHashChange(): void;
}
```

Tab identifiers: `executive`, `revenue`, `listening`, `content`, `segments`, `fraud`.

### 4. Chart Base (`charts/base.js`)

**Responsibility**: Wrap ECharts instances with error handling, empty states, filter awareness.

```typescript
interface ChartConfig {
  containerId: string;
  datasetKey: string;           // Key in DASHBOARD_DATA
  filterable: boolean;          // Whether this chart honors global filters
  filterDimensions?: string[];  // Which filter dimensions apply
  whyThisMatters: string;       // Tooltip text
  buildOption: (data: any[], filters: GlobalFilterState) => EChartsOption;
}

interface BaseChart {
  init(config: ChartConfig): void;
  render(): void;
  onFilterChange(state: GlobalFilterState): void;
  dispose(): void;
  showEmptyState(message: string): void;
  showError(chartId: string, error: Error): void;
}
```

### 5. Formatters (`formatters.js`)

**Responsibility**: Pure functions for display formatting.

```typescript
function formatCurrency(value: number, options?: { precision?: number; sign?: boolean }): string;
function formatPercent(value: number, options?: { inputRange?: '0-1' | '0-100'; precision?: number }): string;
function formatCompactNumber(value: number): string;
function formatDate(isoString: string, granularity: 'day' | 'month' | 'year'): string;
```

All formatters return `"—"` for non-finite inputs (NaN, Infinity, undefined).

### 6. CSV Row Parser (`parsers.js`)

**Responsibility**: Coerce raw string values from Papa Parse rows into typed records.

```typescript
interface ColumnSchema {
  [columnName: string]: 'number' | 'boolean' | 'date' | 'string';
}

interface ParsedRow {
  [key: string]: number | boolean | Date | string | null;
  _errors?: Array<{ column: string; value: string; expectedType: string }>;
}

function parseCsvRow(row: Record<string, string>, schema: ColumnSchema): ParsedRow;
```

### 7. Filter Bar Component (`components/filterBar.js`)

**Responsibility**: Render filter controls, chips, and reset button.

```typescript
interface FilterBarComponent {
  render(container: HTMLElement): void;
  update(state: GlobalFilterState): void;
}
```

### 8. KPI Tile Component (`components/kpiTile.js`)

**Responsibility**: Render a single metric card.

```typescript
interface KPITileConfig {
  label: string;
  value: number | string;
  format: 'currency' | 'percent' | 'compact' | 'raw';
  trend?: { direction: 'up' | 'down' | 'flat'; label: string };
  caption?: string;
}

function renderKPITile(container: HTMLElement, config: KPITileConfig): void;
```

## Data Models

### Data Module Structure (`window.DASHBOARD_DATA`)

The build script produces a single JavaScript object with this shape:

```javascript
window.DASHBOARD_DATA = {
  // JSON files — preserved as-is
  headline_numbers: { /* HeadlineNumbers */ },
  fraud_impact: { /* FraudImpact */ },
  free_conversion: { /* FreeConversion */ },
  genre_country_overindex: { /* GenreCountryOverindex */ },
  pre_churn_behavior: { /* PreChurnBehavior */ },
  distributions: { /* Distributions */ },
  null_report: { /* NullReport */ },
  table_shapes: { /* TableShapes */ },

  // CSV files — converted to arrays of typed row objects
  mrr_decomposition: [ /* MrrDecompositionRow[] */ ],
  revenue_by_tier: [ /* RevenueTierRow[] */ ],
  revenue_by_country: [ /* RevenueCountryRow[] */ ],
  cohort_retention: [ /* CohortRetentionRow[] */ ],
  monthly_churn: [ /* MonthlyChurnRow[] */ ],
  hourly_patterns: [ /* HourlyPatternRow[] */ ],
  daily_patterns: [ /* DailyPatternRow[] */ ],
  monthly_trends: [ /* MonthlyTrendRow[] */ ],
  skip_by_genre: [ /* SkipByGenreRow[] */ ],
  engagement_by_tier: [ /* EngagementTierRow[] */ ],
  artist_performance: [ /* ArtistRow[] */ ],
  track_performance: [ /* TrackRow[] */ ],
  genre_performance: [ /* GenreRow[] */ ],
  algo_vs_nonalgo: [ /* AlgoComparisonRow[] */ ],
  playlist_performance: [ /* PlaylistRow[] */ ],
  track_release_year_perf: [ /* TrackReleaseYearRow[] */ ],
  tier_by_country: [ /* TierCountryRow[] */ ],
  tier_by_age: [ /* TierAgeRow[] */ ],
  ltv_by_tier: [ /* LtvTierRow[] */ ],
  ltv_by_country: [ /* LtvCountryRow[] */ ],
  ltv_by_age: [ /* LtvAgeRow[] */ ],
  tier_migration_matrix: [ /* TierMigrationRow[] */ ],
  churn_by_engagement: [ /* ChurnEngagementRow[] */ ],
  fraud_behavior_comparison: [ /* FraudBehaviorRow[] */ ],
  hourly_fraud: [ /* HourlyFraudRow[] */ ],
  fraud_by_country: [ /* FraudCountryRow[] */ ],
  fraud_by_tier: [ /* FraudTierRow[] */ ],
  fraud_by_age: [ /* FraudAgeRow[] */ ],
  device_fraud: [ /* DeviceFraudRow[] */ ],
  user_suspicious_flags: [ /* SuspiciousUserRow[] */ ],

  // Narrative annotations extracted from findings.md
  _narratives: {
    executive_summary: "...",
    revenue_health: "...",
    customer_behaviour: "...",
    content_catalogue: "...",
    user_segmentation: "...",
    fraud_risk: "...",
    top_3_findings: ["...", "...", "..."],
    top_3_recommendations: ["...", "...", "..."]
  }
};
```

### Key Row Type Definitions

```typescript
// MRR Decomposition (monthly)
interface MrrDecompositionRow {
  year_month: string;       // "2021-01"
  net_new: number;
  expansion: number;
  contraction: number;      // negative
  churned: number;          // negative
  net_change: number;
  cumulative_mrr: number;
}

// Revenue by Tier
interface RevenueTierRow {
  subscription_tier: string;  // "Free" | "Premium" | "Family"
  sessions: number;
  total_revenue: number;
  avg_revenue_per_session: number;
  avg_duration: number;
  skip_rate: number;          // 0-1 range
  unique_users: number;
  revenue_share_pct: number;
  session_share_pct: number;
  arpu: number;
}

// Cohort Retention
interface CohortRetentionRow {
  signup_cohort: string;      // "2021-Q1" or "2021-01"
  retention_30d: number;      // percentage
  retention_90d: number;
  retention_180d: number;
  retention_365d: number;
  retention_730d: number;
}

// Hourly Fraud
interface HourlyFraudRow {
  hour: number;               // 0-23
  total_sessions: number;
  fraud_sessions: number;
  non_fraud_sessions: number;
  fraud_pct: number;
}

// Tier Migration
interface TierMigrationRow {
  from_tier: string;
  to_tier: string;
  count: number;
  total_mrr_change: number;
}
```

### Global Filter State Model

```typescript
interface GlobalFilterState {
  countries: string[];   // Empty array = no filter (show all)
  tiers: string[];       // Empty array = no filter (show all)
  dateRange: [string, string] | null;  // null = full range
}
```

### Filter Application Logic

Datasets are classified as **filterable** or **unfilterable** based on whether they contain the filter dimension columns:

| Filter Dimension | Column Required | Example Filterable Datasets |
|-----------------|----------------|---------------------------|
| Country | `country`, `country_code`, or `country_name` | `revenue_by_country`, `fraud_by_country`, `tier_by_country` |
| Tier | `subscription_tier` or `tier` | `revenue_by_tier`, `engagement_by_tier`, `fraud_by_tier` |
| Date Range | `year_month`, `date`, or temporal key | `mrr_decomposition`, `monthly_trends`, `monthly_churn` |

Unfilterable datasets (e.g., `headline_numbers.json`, `genre_country_overindex.json`) display a "not filtered" indicator when filters are active.

### Chart-to-Dataset Mapping

| Tab | Chart | Dataset Key | Filterable |
|-----|-------|-------------|-----------|
| Executive | KPI Tiles | `headline_numbers`, `fraud_impact` | No |
| Executive | MRR Line | `mrr_decomposition` | Date only |
| Revenue | MRR Decomposition | `mrr_decomposition` | Date only |
| Revenue | Revenue by Tier | `revenue_by_tier` | No (pre-aggregated) |
| Revenue | Revenue by Country | `revenue_by_country` | Country |
| Revenue | Cohort Retention | `cohort_retention` | No |
| Revenue | Monthly Churn | `monthly_churn` | Date only |
| Listening | Hourly Patterns | `hourly_patterns` | No |
| Listening | Daily Patterns | `daily_patterns` | No |
| Listening | Monthly Trends | `monthly_trends` | Date only |
| Listening | Skip by Genre | `skip_by_genre` | No |
| Listening | Pre-Churn Indicator | `pre_churn_behavior` | No |
| Listening | Engagement by Tier | `engagement_by_tier` | No |
| Content | Artist Leaderboard | `artist_performance` | No |
| Content | Track Leaderboard | `track_performance` | No |
| Content | Genre Performance | `genre_performance` | No |
| Content | Algo vs Non-Algo | `algo_vs_nonalgo` | No |
| Content | Genre × Country Heatmap | `genre_country_overindex` | Country |
| Content | Playlist Performance | `playlist_performance` | No |
| Content | Track Release Year | `track_release_year_perf` | No |
| Segments | Cohort Retention | `cohort_retention` | No |
| Segments | Tier by Country | `tier_by_country` | Country |
| Segments | Tier by Age | `tier_by_age` | No |
| Segments | LTV Comparison | `ltv_by_tier`, `ltv_by_country`, `ltv_by_age` | Varies |
| Segments | Free Conversion | `free_conversion` | No |
| Segments | Tier Migration Sankey | `tier_migration_matrix` | No |
| Segments | Churn by Engagement | `churn_by_engagement` | No |
| Fraud | Behavior Comparison | `fraud_behavior_comparison` | No |
| Fraud | Hourly Fraud Strip | `hourly_fraud` | No |
| Fraud | Fraud by Country | `fraud_by_country` | Country |
| Fraud | Fraud by Tier/Age | `fraud_by_tier`, `fraud_by_age` | No |
| Fraud | Device Fraud | `device_fraud` | No |
| Fraud | Revenue at Risk | `fraud_impact` | No |
| Fraud | Suspicious Users | `user_suspicious_flags` | No |



## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Formatter round-trip preservation

*For any* finite number `x` within the documented supported range of a formatter (`formatCurrency`, `formatPercent`, `formatCompactNumber`), applying the formatter and then parsing the resulting string back to a number should yield a value approximately equal to `x` within the formatter's documented precision (e.g., ±0.01 for currency with 2 decimal places).

**Validates: Requirements 13.8**

### Property 2: Non-finite input fallback

*For any* non-finite numeric value (NaN, Infinity, -Infinity) passed to `formatCurrency`, `formatPercent`, `formatCompactNumber`, or `formatDate`, the formatter shall return the string `"—"` without throwing an exception.

**Validates: Requirements 13.6, 15.4**

### Property 3: CSV row parser type coercion

*For any* row object (mapping column names to string values) and any valid column schema, `parseCsvRow` shall return a record where each column value is either (a) correctly coerced to the declared type (`number`, `boolean`, `date`, `string`) or (b) `null` with a corresponding entry in the `_errors` array when coercion is impossible.

**Validates: Requirements 13.5, 13.7**

### Property 4: CSV row parser idempotence

*For any* row object and schema, calling `parseCsvRow` on an already-parsed record with the same schema shall return a record equivalent to the input — i.e., `parseCsvRow(parseCsvRow(row, schema), schema) ≡ parseCsvRow(row, schema)`.

**Validates: Requirements 13.9**

### Property 5: Filter toggle is self-inverse

*For any* filter dimension value (country name, tier name) and any initial `GlobalFilterState`, toggling that value twice shall return the filter state to its original value — i.e., `toggle(toggle(state, value)) ≡ state`.

**Validates: Requirements 9.7, 4.7, 4.8**

### Property 6: Filter reset produces canonical empty state

*For any* `GlobalFilterState` (regardless of how many countries, tiers, or date ranges are set), calling `reset()` shall produce the state `{ countries: [], tiers: [], dateRange: null }`.

**Validates: Requirements 9.3**

### Property 7: Filter application — union within dimension, intersection across

*For any* dataset (array of row objects with `country` and `tier` columns) and any `GlobalFilterState` with non-empty `countries` and `tiers`, the filtered result shall contain exactly those rows where `row.country ∈ state.countries AND row.tier ∈ state.tiers`. When a dimension's filter array is empty, that dimension imposes no constraint.

**Validates: Requirements 9.8**

### Property 8: Tab identifier ↔ URL hash round-trip

*For any* valid tab identifier in the set `{executive, revenue, listening, content, segments, fraud}`, setting that tab as active shall update the URL hash to `#<tabId>`, and loading the page with that hash shall activate the corresponding tab — i.e., `activateFromHash(hashOf(activate(tabId))) ≡ tabId`.

**Validates: Requirements 2.5, 2.6**

### Property 9: Health scorecard threshold classifier

*For any* numeric percentage value `p` (0–100), the threshold classifier shall assign:
- **Fraud Risk**: red if `p > 25`, amber if `10 ≤ p ≤ 25`, green if `p < 10`
- **Retention**: green if `p ≥ 85`, amber if `70 ≤ p < 85`, red if `p < 70`

The classifier shall be total (defined for all finite inputs) and deterministic.

**Validates: Requirements 3.5, 3.6**

### Property 10: Filter chip count equals active filter values

*For any* `GlobalFilterState`, the number of rendered filter chips shall equal `state.countries.length + state.tiers.length + (state.dateRange !== null ? 1 : 0)`.

**Validates: Requirements 9.4**

### Property 11: Tab switch preserves filter state

*For any* `GlobalFilterState` and any pair of tab identifiers `(tabA, tabB)`, switching from `tabA` to `tabB` shall not modify the `GlobalFilterState` — i.e., `getState()` before and after the switch are deeply equal.

**Validates: Requirements 2.4**

### Property 12: Chart error isolation

*For any* tab containing multiple charts, if one chart's `buildOption` function throws an exception, all other charts on that tab shall still render successfully, and the failing chart shall display an empty-state placeholder.

**Validates: Requirements 12.3, 15.5**

## Error Handling

### Strategy: Graceful Degradation

The dashboard follows a "never crash the page" philosophy. Errors are isolated at the chart level so that a single bad dataset or rendering failure does not take down the entire application.

### Error Boundaries

| Scope | Behavior | User Feedback |
|-------|----------|---------------|
| **Page-level** (Data_Module missing) | Render error banner, keep navigation functional | "Dashboard data not loaded — please rebuild" |
| **Tab-level** (all charts on a tab fail) | Each chart shows individual empty state | Multiple "Data not available" placeholders |
| **Chart-level** (single chart throws) | Catch exception, log to console, show placeholder | "Data not available" with dataset name |
| **Filter-level** (filter produces empty result) | Render empty-state message in chart area | "No data for current filter selection" |
| **Formatter-level** (invalid input) | Return fallback string `"—"` | Dash displayed in KPI or axis label |
| **Parser-level** (un-coercible value) | Set column to `null`, record in `_errors` | Value displays as `"—"` in UI |

### Error Handling Flow

```mermaid
flowchart TD
    A[Chart Render Attempt] --> B{Data_Module exists?}
    B -->|No| C[Page-level error banner]
    B -->|Yes| D{Dataset key exists?}
    D -->|No| E[Empty state: 'Data not available']
    D -->|Yes| F{Apply filters}
    F --> G{Rows remaining?}
    G -->|No| H[Empty state: 'No data for current filter selection']
    G -->|Yes| I{ECharts setOption}
    I -->|Throws| J[Catch, log, show placeholder]
    I -->|Success| K[Chart rendered]
```

### Console Logging

All caught errors are logged with:
- Chart identifier (container ID or dataset key)
- Error message and stack trace
- Current filter state at time of failure

This aids debugging without exposing errors to end users.

## Testing Strategy

### Testing Approach

The dashboard uses a dual testing strategy combining property-based tests for pure logic and example-based tests for integration and rendering.

### Property-Based Tests (fast-check)

**Library**: [fast-check](https://github.com/dubzzz/fast-check) — the standard PBT library for JavaScript/TypeScript.

**Configuration**: Minimum 100 iterations per property test.

**Scope**: All pure functions in `formatters.js`, `parsers.js`, `state.js`, and `filters.js`.

Each property test references its design document property:

```javascript
// Feature: streaming-analytics-dashboard, Property 1: Formatter round-trip preservation
fc.assert(
  fc.property(fc.double({ min: -1e9, max: 1e9, noNaN: true }), (x) => {
    const formatted = formatCurrency(x, { precision: 2 });
    const parsed = parseCurrencyString(formatted);
    return Math.abs(parsed - x) < 0.01;
  }),
  { numRuns: 100 }
);
```

**Properties to implement**:
| Property | Module Under Test | Generator Strategy |
|----------|------------------|-------------------|
| P1: Formatter round-trip | `formatters.js` | `fc.double` for numbers in supported ranges |
| P2: Non-finite fallback | `formatters.js` | `fc.constantFrom(NaN, Infinity, -Infinity)` |
| P3: CSV parser coercion | `parsers.js` | `fc.record` with string values + schema |
| P4: CSV parser idempotence | `parsers.js` | `fc.record` with mixed types |
| P5: Filter toggle self-inverse | `state.js` | `fc.constantFrom(...countries)` + random state |
| P6: Filter reset | `state.js` | Arbitrary `GlobalFilterState` |
| P7: Filter application logic | `filters.js` | `fc.array(fc.record(...))` + random filter state |
| P8: Tab ↔ hash round-trip | `router.js` | `fc.constantFrom(...tabIds)` |
| P9: Threshold classifier | `charts/executive.js` | `fc.double({ min: 0, max: 100 })` |
| P10: Chip count | `components/filterBar.js` | Arbitrary `GlobalFilterState` |
| P11: Tab switch preserves state | `state.js` + `router.js` | Random state + random tab pair |
| P12: Chart error isolation | `charts/base.js` | Random chart configs with one throwing |

### Example-Based Unit Tests (Vitest)

**Library**: Vitest (fast, ESM-native, compatible with fast-check).

**Scope**: Specific rendering behaviors, integration points, and edge cases.

| Test Area | Examples |
|-----------|----------|
| Tab rendering | Each tab renders expected chart containers |
| KPI tiles | Correct values from `headline_numbers.json` |
| Filter bar | Chips appear/disappear on state change |
| Empty states | Missing data shows placeholder text |
| Build script | Output contains expected keys, manifest comment |
| Visual emphasis | 3-5 AM hours have contrast color class |

### Integration Tests

**Scope**: Build script end-to-end, full page load, cross-tab navigation.

| Test | Approach |
|------|----------|
| Build script produces valid HTML | Run `build.py`, open output, check no JS errors |
| All datasets loaded | Verify `Object.keys(DASHBOARD_DATA).length` matches expected |
| CDN fallback | Verify page doesn't crash if CDN is unreachable (graceful degradation) |

### Test File Structure

```
dashboard/
├── tests/
│   ├── formatters.property.test.js    # Properties 1, 2
│   ├── parsers.property.test.js       # Properties 3, 4
│   ├── state.property.test.js         # Properties 5, 6, 10, 11
│   ├── filters.property.test.js       # Property 7
│   ├── router.property.test.js        # Property 8
│   ├── threshold.property.test.js     # Property 9
│   ├── chartBase.property.test.js     # Property 12
│   ├── formatters.unit.test.js        # Example-based formatter tests
│   ├── tabs.unit.test.js              # Tab rendering examples
│   └── build.integration.test.js      # Build script integration
```

### Running Tests

```bash
# Unit + property tests
npx vitest --run

# Property tests only
npx vitest --run tests/*.property.test.js

# Integration tests (requires Python)
npx vitest --run tests/build.integration.test.js
```
