/**
 * Formatters module — pure formatting functions for the Streaming Analytics Dashboard.
 * All formatters return "—" for non-finite inputs (NaN, Infinity, undefined).
 */

const FALLBACK = '—';

/**
 * Returns true if the value is a finite number suitable for formatting.
 * @param {*} value
 * @returns {boolean}
 */
function isFiniteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

/**
 * Format a number as a USD currency string.
 *
 * @param {number} value - The numeric value to format.
 * @param {object} [options]
 * @param {number} [options.precision=2] - Number of decimal places.
 * @param {boolean} [options.sign=false] - Whether to show explicit "+" for positive values.
 * @returns {string} USD-formatted string or "—" for non-finite inputs.
 */
export function formatCurrency(value, options = {}) {
  if (!isFiniteNumber(value)) return FALLBACK;

  const { precision = 2, sign = false } = options;

  const absFormatted = Math.abs(value).toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: precision,
    maximumFractionDigits: precision,
  });

  if (value < 0) {
    return `-${absFormatted}`;
  }
  if (sign && value > 0) {
    return `+${absFormatted}`;
  }
  return absFormatted;
}

/**
 * Format a number as a percentage string.
 *
 * @param {number} value - The numeric value to format.
 * @param {object} [options]
 * @param {'0-1'|'0-100'} [options.inputRange='0-1'] - Whether the input is in 0-1 or 0-100 range.
 * @param {number} [options.precision=1] - Number of decimal places.
 * @returns {string} Percent string or "—" for non-finite inputs.
 */
export function formatPercent(value, options = {}) {
  if (!isFiniteNumber(value)) return FALLBACK;

  const { inputRange = '0-1', precision = 1 } = options;

  const pct = inputRange === '0-1' ? value * 100 : value;

  return `${pct.toFixed(precision)}%`;
}

/**
 * Format a number as a compact string (e.g., 1.2K, 3.4M, 5.6B).
 * Values with absolute magnitude < 1000 are returned as regular strings.
 *
 * @param {number} value - The numeric value to format.
 * @returns {string} Compact string or "—" for non-finite inputs.
 */
export function formatCompactNumber(value) {
  if (!isFiniteNumber(value)) return FALLBACK;

  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';

  if (abs >= 1e9) {
    return `${sign}${(abs / 1e9).toFixed(1)}B`;
  }
  if (abs >= 1e6) {
    return `${sign}${(abs / 1e6).toFixed(1)}M`;
  }
  if (abs >= 1e3) {
    return `${sign}${(abs / 1e3).toFixed(1)}K`;
  }

  // For values < 1000, return a regular string representation
  return value.toString();
}

/**
 * Format an ISO date string at the specified granularity.
 *
 * @param {string} isoString - An ISO 8601 date string (e.g., "2024-03-15").
 * @param {'day'|'month'|'year'} granularity - The display granularity.
 * @returns {string} Formatted date string or "—" for invalid inputs.
 */
export function formatDate(isoString, granularity = 'day') {
  if (isoString == null || typeof isoString !== 'string') return FALLBACK;

  const date = new Date(isoString);
  if (!isFiniteNumber(date.getTime())) return FALLBACK;

  switch (granularity) {
    case 'year':
      return date.getUTCFullYear().toString();
    case 'month':
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        timeZone: 'UTC',
      });
    case 'day':
    default:
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        timeZone: 'UTC',
      });
  }
}
