/**
 * Filter Application Logic
 *
 * Applies global filter state to datasets. Implements:
 * - Union within dimension (OR): multiple values in same dimension means row matches ANY
 * - Intersection across dimensions (AND): row must satisfy ALL active dimension filters
 * - Empty filter array means no constraint for that dimension
 * - Returns full dataset when all filters are empty
 */

/**
 * Column name mappings for each filter dimension.
 * A dataset is filterable on a dimension if it contains one of these columns.
 */
const COUNTRY_COLUMNS = ['country', 'country_code', 'country_name'];
const TIER_COLUMNS = ['subscription_tier', 'tier'];
const DATE_COLUMNS = ['year_month', 'date'];

/**
 * Finds the first matching column name in a row object for a given dimension.
 * @param {object} row - A data row object
 * @param {string[]} candidates - Candidate column names to check
 * @returns {string|null} The matching column name, or null if none found
 */
function findColumn(row, candidates) {
  for (const col of candidates) {
    if (col in row) {
      return col;
    }
  }
  return null;
}

/**
 * Determines if a date value falls within the given range (inclusive).
 * Supports year_month format ("2021-01") and full ISO date strings.
 * @param {string} value - The date value from the row
 * @param {[string, string]} dateRange - [start, end] date strings
 * @returns {boolean}
 */
function isInDateRange(value, dateRange) {
  if (!value || !dateRange) return true;
  const [start, end] = dateRange;
  // String comparison works for ISO date formats (YYYY-MM-DD, YYYY-MM)
  return value >= start && value <= end;
}

/**
 * Applies global filters to a dataset.
 *
 * @param {object[]} dataset - Array of row objects to filter
 * @param {{ countries: string[], tiers: string[], dateRange: [string, string] | null }} state - Global filter state
 * @param {string[]} [filterDimensions] - Optional list of dimensions to apply ('country', 'tier', 'dateRange').
 *   If not provided, all applicable dimensions are auto-detected from the dataset columns.
 * @returns {object[]} Filtered array of row objects
 */
export function applyFilters(dataset, state, filterDimensions) {
  if (!dataset || dataset.length === 0) {
    return dataset || [];
  }

  // If all filters are empty/null, return full dataset immediately
  const hasCountryFilter = state.countries && state.countries.length > 0;
  const hasTierFilter = state.tiers && state.tiers.length > 0;
  const hasDateFilter = state.dateRange !== null && state.dateRange !== undefined;

  if (!hasCountryFilter && !hasTierFilter && !hasDateFilter) {
    return dataset;
  }

  // Detect applicable columns from the first row
  const sampleRow = dataset[0];
  const countryCol = findColumn(sampleRow, COUNTRY_COLUMNS);
  const tierCol = findColumn(sampleRow, TIER_COLUMNS);
  const dateCol = findColumn(sampleRow, DATE_COLUMNS);

  // Determine which dimensions to apply
  const applyCountry = hasCountryFilter && countryCol !== null &&
    (!filterDimensions || filterDimensions.includes('country'));
  const applyTier = hasTierFilter && tierCol !== null &&
    (!filterDimensions || filterDimensions.includes('tier'));
  const applyDate = hasDateFilter && dateCol !== null &&
    (!filterDimensions || filterDimensions.includes('dateRange'));

  // If no applicable filters, return full dataset
  if (!applyCountry && !applyTier && !applyDate) {
    return dataset;
  }

  return dataset.filter((row) => {
    // Intersection across dimensions (AND): row must satisfy ALL active filters

    // Country filter: union within dimension (OR)
    if (applyCountry) {
      const rowCountry = row[countryCol];
      if (!state.countries.includes(rowCountry)) {
        return false;
      }
    }

    // Tier filter: union within dimension (OR)
    if (applyTier) {
      const rowTier = row[tierCol];
      if (!state.tiers.includes(rowTier)) {
        return false;
      }
    }

    // Date range filter
    if (applyDate) {
      const rowDate = row[dateCol];
      if (!isInDateRange(rowDate, state.dateRange)) {
        return false;
      }
    }

    return true;
  });
}

/**
 * Detects which filter dimensions a dataset supports based on its columns.
 * @param {object[]} dataset - Array of row objects
 * @returns {{ country: string|null, tier: string|null, date: string|null }} Map of dimension to column name
 */
export function detectFilterDimensions(dataset) {
  if (!dataset || dataset.length === 0) {
    return { country: null, tier: null, date: null };
  }

  const sampleRow = dataset[0];
  return {
    country: findColumn(sampleRow, COUNTRY_COLUMNS),
    tier: findColumn(sampleRow, TIER_COLUMNS),
    date: findColumn(sampleRow, DATE_COLUMNS),
  };
}
