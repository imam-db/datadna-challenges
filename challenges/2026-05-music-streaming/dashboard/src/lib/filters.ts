/**
 * Applies global filter state to datasets.
 * Union within a dimension (OR), intersection across dimensions (AND).
 * An empty dimension is no constraint; all-empty returns the dataset unchanged.
 */


export type Row = Record<string, unknown>;
/** Same shape as FilterState, with a looser dateRange so plain arrays are accepted. */
export interface FilterInput {
  countries: string[];
  tiers: string[];
  dateRange: readonly string[] | null;
}
export type FilterDimension = 'country' | 'tier' | 'dateRange';

const COUNTRY_COLUMNS = ['country', 'country_code', 'country_name'];
const TIER_COLUMNS = ['subscription_tier', 'tier'];
const DATE_COLUMNS = ['year_month', 'date'];

function findColumn(row: Row, candidates: string[]): string | null {
  for (const col of candidates) if (col in row) return col;
  return null;
}

function isInDateRange(value: unknown, range: readonly string[]): boolean {
  if (!value || typeof value !== 'string') return true;
  return value >= range[0] && value <= range[1];
}

export function applyFilters<T extends Row>(
  dataset: T[] | null | undefined,
  state: FilterInput,
  filterDimensions?: FilterDimension[],
): T[] {
  if (!dataset || dataset.length === 0) return dataset || [];

  const hasCountry = !!state.countries && state.countries.length > 0;
  const hasTier = !!state.tiers && state.tiers.length > 0;
  const hasDate = state.dateRange !== null && state.dateRange !== undefined;
  if (!hasCountry && !hasTier && !hasDate) return dataset;

  const sample = dataset[0];
  const countryCol = findColumn(sample, COUNTRY_COLUMNS);
  const tierCol = findColumn(sample, TIER_COLUMNS);
  const dateCol = findColumn(sample, DATE_COLUMNS);

  const applyCountry = hasCountry && countryCol !== null && (!filterDimensions || filterDimensions.includes('country'));
  const applyTier = hasTier && tierCol !== null && (!filterDimensions || filterDimensions.includes('tier'));
  const applyDate = hasDate && dateCol !== null && (!filterDimensions || filterDimensions.includes('dateRange'));
  if (!applyCountry && !applyTier && !applyDate) return dataset;

  return dataset.filter((row) => {
    if (applyCountry && !state.countries.includes(row[countryCol!] as string)) return false;
    if (applyTier && !state.tiers.includes(row[tierCol!] as string)) return false;
    if (applyDate && !isInDateRange(row[dateCol!], state.dateRange!)) return false;
    return true;
  });
}

/** Which filter dimensions a dataset supports, as column names. */
export function detectFilterDimensions(
  dataset: Row[] | null | undefined,
): { country: string | null; tier: string | null; date: string | null } {
  if (!dataset || dataset.length === 0) return { country: null, tier: null, date: null };
  const sample = dataset[0];
  return {
    country: findColumn(sample, COUNTRY_COLUMNS),
    tier: findColumn(sample, TIER_COLUMNS),
    date: findColumn(sample, DATE_COLUMNS),
  };
}

/** Active dimensions of a filter state. */
export function activeDimensions(state: FilterInput): FilterDimension[] {
  const out: FilterDimension[] = [];
  if (state.countries.length) out.push('country');
  if (state.tiers.length) out.push('tier');
  if (state.dateRange) out.push('dateRange');
  return out;
}

/** Number of chips the filter bar shows: one per active country/tier value, plus one for a date range. */
export function computeChipCount(state: FilterInput): number {
  return state.countries.length + state.tiers.length + (state.dateRange ? 1 : 0);
}
