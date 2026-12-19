/** Pure formatting helpers. All return "—" for non-finite inputs. */

const FALLBACK = '—';

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

export function formatCurrency(value: unknown, options: { precision?: number; sign?: boolean } = {}): string {
  if (!isFiniteNumber(value)) return FALLBACK;
  const { precision = 2, sign = false } = options;
  const abs = Math.abs(value).toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: precision,
    maximumFractionDigits: precision,
  });
  if (value < 0) return `-${abs}`;
  if (sign && value > 0) return `+${abs}`;
  return abs;
}

export function formatPercent(
  value: unknown,
  options: { inputRange?: '0-1' | '0-100'; precision?: number } = {},
): string {
  if (!isFiniteNumber(value)) return FALLBACK;
  const { inputRange = '0-1', precision = 1 } = options;
  const pct = inputRange === '0-1' ? value * 100 : value;
  return `${pct.toFixed(precision)}%`;
}

export function formatCompactNumber(value: unknown): string {
  if (!isFiniteNumber(value)) return FALLBACK;
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1e9) return `${sign}${(abs / 1e9).toFixed(1)}B`;
  if (abs >= 1e6) return `${sign}${(abs / 1e6).toFixed(1)}M`;
  if (abs >= 1e3) return `${sign}${(abs / 1e3).toFixed(1)}K`;
  return value.toString();
}

export function formatDate(isoString: unknown, granularity: 'day' | 'month' | 'year' = 'day'): string {
  if (isoString == null || typeof isoString !== 'string') return FALLBACK;
  const date = new Date(isoString);
  if (!isFiniteNumber(date.getTime())) return FALLBACK;
  switch (granularity) {
    case 'year':
      return date.getUTCFullYear().toString();
    case 'month':
      return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', timeZone: 'UTC' });
    default:
      return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
  }
}

export type ValueFormat = 'currency' | 'currency0' | 'percent' | 'percent100' | 'compact' | 'raw' | 'integer' | 'decimal';

/** Formats a value for a KPI tile or table cell. Strings pass through. */
export function formatValue(value: unknown, format: ValueFormat = 'raw'): string {
  if (typeof value === 'string') return value;
  switch (format) {
    case 'currency':
      return formatCurrency(value);
    case 'currency0':
      return formatCurrency(value, { precision: 0 });
    case 'integer':
      return isFiniteNumber(value) ? Math.round(value).toLocaleString('en-US') : FALLBACK;
    case 'percent':
      return formatPercent(value);
    case 'percent100':
      return formatPercent(value, { inputRange: '0-100' });
    case 'compact':
      return formatCompactNumber(value);
    case 'decimal':
      return isFiniteNumber(value) ? value.toFixed(2) : FALLBACK;
    default:
      return isFiniteNumber(value) ? value.toLocaleString('en-US') : FALLBACK;
  }
}
