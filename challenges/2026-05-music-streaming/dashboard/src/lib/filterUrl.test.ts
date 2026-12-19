import { describe, expect, it } from 'vitest';
import * as fc from 'fast-check';
import { filtersFromSearch, searchForFilters } from './filterUrl';
import { createFilterStateManager } from './state';

describe('filters in the URL', () => {
  it('reads countries, tiers and a month range', () => {
    expect(filtersFromSearch('?country=FR,JP&tier=Premium&from=2023-01&to=2023-12')).toEqual({
      countries: ['FR', 'JP'], tiers: ['Premium'], dateRange: ['2023-01', '2023-12'],
    });
  });

  it('drops values it does not recognise', () => {
    expect(filtersFromSearch('?country=France,fr,,XYZ&tier=Gold,Free&from=2023-13&to=2023-12')).toEqual({
      countries: ['FR'], tiers: ['Free'], dateRange: null,
    });
    expect(filtersFromSearch('?from=2024-05&to=2023-01').dateRange).toBeNull();
    expect(filtersFromSearch('?from=2024-05').dateRange).toBeNull();
  });

  it('keeps other parameters and leaves no empty ones', () => {
    expect(searchForFilters('?users=genuine&country=DE', { countries: [], tiers: [], dateRange: null })).toBe('?users=genuine');
    expect(searchForFilters('', { countries: ['FR', 'JP'], tiers: [], dateRange: ['2023-01', '2023-02'] })).toBe('?country=FR,JP&from=2023-01&to=2023-02');
  });

  it('round-trips any valid state (property)', () => {
    const month = fc.tuple(fc.integer({ min: 2021, max: 2024 }), fc.integer({ min: 1, max: 12 })).map(([y, m]) => `${y}-${String(m).padStart(2, '0')}`);
    const state = fc.record({
      countries: fc.uniqueArray(fc.constantFrom('AU', 'BR', 'CA', 'DE', 'FR', 'GB', 'JP', 'MX', 'SE', 'US')),
      tiers: fc.uniqueArray(fc.constantFrom('Free', 'Premium', 'Family')),
      dateRange: fc.option(fc.tuple(month, month).map(([a, b]) => (a <= b ? [a, b] : [b, a]) as [string, string]), { nil: null }),
    });
    fc.assert(fc.property(state, fc.constantFrom('', '?users=genuine'), (s, other) => {
      const search = searchForFilters(other, s);
      expect(filtersFromSearch(search)).toEqual(s);
      expect(new URLSearchParams(search).get('users')).toBe(other ? 'genuine' : null);
    }));
  });

  it('a state manager can start from a state', () => {
    const m = createFilterStateManager({ countries: ['FR'], tiers: [], dateRange: ['2023-01', '2023-03'] });
    expect(m.getState()).toEqual({ countries: ['FR'], tiers: [], dateRange: ['2023-01', '2023-03'] });
  });
});
