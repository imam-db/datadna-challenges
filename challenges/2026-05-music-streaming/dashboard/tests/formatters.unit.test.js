import { describe, it, expect } from 'vitest';
import {
  formatCurrency,
  formatPercent,
  formatCompactNumber,
  formatDate,
} from '../src/formatters.js';

describe('formatCurrency', () => {
  it('formats positive values as USD', () => {
    expect(formatCurrency(1234.56)).toBe('$1,234.56');
  });

  it('formats negative values with minus sign', () => {
    expect(formatCurrency(-500)).toBe('-$500.00');
  });

  it('shows explicit + sign when sign option is true', () => {
    expect(formatCurrency(100, { sign: true })).toBe('+$100.00');
  });

  it('does not show + sign for zero even with sign option', () => {
    expect(formatCurrency(0, { sign: true })).toBe('$0.00');
  });

  it('respects configurable precision', () => {
    expect(formatCurrency(99.999, { precision: 0 })).toBe('$100');
    expect(formatCurrency(99.999, { precision: 3 })).toBe('$99.999');
  });

  it('returns "—" for NaN', () => {
    expect(formatCurrency(NaN)).toBe('—');
  });

  it('returns "—" for Infinity', () => {
    expect(formatCurrency(Infinity)).toBe('—');
    expect(formatCurrency(-Infinity)).toBe('—');
  });

  it('returns "—" for undefined', () => {
    expect(formatCurrency(undefined)).toBe('—');
  });

  it('returns "—" for non-number types', () => {
    expect(formatCurrency('hello')).toBe('—');
    expect(formatCurrency(null)).toBe('—');
  });
});

describe('formatPercent', () => {
  it('formats 0-1 range by default', () => {
    expect(formatPercent(0.456)).toBe('45.6%');
  });

  it('formats 0-100 range when specified', () => {
    expect(formatPercent(45.6, { inputRange: '0-100' })).toBe('45.6%');
  });

  it('respects configurable precision', () => {
    expect(formatPercent(0.12345, { precision: 2 })).toBe('12.35%');
    expect(formatPercent(0.12345, { precision: 0 })).toBe('12%');
  });

  it('handles zero', () => {
    expect(formatPercent(0)).toBe('0.0%');
  });

  it('handles 100%', () => {
    expect(formatPercent(1)).toBe('100.0%');
  });

  it('returns "—" for NaN', () => {
    expect(formatPercent(NaN)).toBe('—');
  });

  it('returns "—" for Infinity', () => {
    expect(formatPercent(Infinity)).toBe('—');
  });

  it('returns "—" for undefined', () => {
    expect(formatPercent(undefined)).toBe('—');
  });
});

describe('formatCompactNumber', () => {
  it('returns compact string for thousands', () => {
    expect(formatCompactNumber(1200)).toBe('1.2K');
    expect(formatCompactNumber(5000)).toBe('5.0K');
  });

  it('returns compact string for millions', () => {
    expect(formatCompactNumber(3400000)).toBe('3.4M');
  });

  it('returns compact string for billions', () => {
    expect(formatCompactNumber(2500000000)).toBe('2.5B');
  });

  it('returns regular string for values < 1000', () => {
    expect(formatCompactNumber(999)).toBe('999');
    expect(formatCompactNumber(0)).toBe('0');
    expect(formatCompactNumber(42)).toBe('42');
  });

  it('handles negative values', () => {
    expect(formatCompactNumber(-1500)).toBe('-1.5K');
    expect(formatCompactNumber(-3000000)).toBe('-3.0M');
  });

  it('returns "—" for NaN', () => {
    expect(formatCompactNumber(NaN)).toBe('—');
  });

  it('returns "—" for Infinity', () => {
    expect(formatCompactNumber(Infinity)).toBe('—');
  });

  it('returns "—" for undefined', () => {
    expect(formatCompactNumber(undefined)).toBe('—');
  });
});

describe('formatDate', () => {
  it('formats with day granularity', () => {
    const result = formatDate('2024-03-15', 'day');
    expect(result).toContain('Mar');
    expect(result).toContain('15');
    expect(result).toContain('2024');
  });

  it('formats with month granularity', () => {
    const result = formatDate('2024-03-15', 'month');
    expect(result).toContain('Mar');
    expect(result).toContain('2024');
    expect(result).not.toContain('15');
  });

  it('formats with year granularity', () => {
    expect(formatDate('2024-03-15', 'year')).toBe('2024');
  });

  it('handles ISO datetime strings', () => {
    const result = formatDate('2024-01-01T00:00:00Z', 'day');
    expect(result).toContain('Jan');
    expect(result).toContain('2024');
  });

  it('returns "—" for invalid date strings', () => {
    expect(formatDate('not-a-date', 'day')).toBe('—');
  });

  it('returns "—" for null', () => {
    expect(formatDate(null, 'day')).toBe('—');
  });

  it('returns "—" for undefined', () => {
    expect(formatDate(undefined, 'day')).toBe('—');
  });

  it('returns "—" for empty string', () => {
    expect(formatDate('', 'day')).toBe('—');
  });
});
