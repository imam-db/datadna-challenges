import * as fc from 'fast-check';
import { applyFilters, computeChipCount } from './filters';
import { createFilterStateManager } from './state';

const code = fc.constantFrom('FR', 'JP', 'US', 'BR', 'DE');
const tier = fc.constantFrom('Free', 'Premium', 'Family');

describe('filter state properties', () => {
  it('toggling a value twice returns to the original state', () => {
    fc.assert(fc.property(fc.array(code), fc.array(tier), code, tier, (cs, ts, c, t) => {
      const m = createFilterStateManager();
      m.setCountries([...new Set(cs)]);
      m.setTiers([...new Set(ts)]);
      const before = m.getState();
      m.toggleCountry(c); m.toggleCountry(c);
      m.toggleTier(t); m.toggleTier(t);
      expect(m.getState().countries.slice().sort()).toEqual(before.countries.slice().sort());
      expect(m.getState().tiers.slice().sort()).toEqual(before.tiers.slice().sort());
    }));
  });

  it('reset always gives the canonical empty state', () => {
    fc.assert(fc.property(fc.array(code), fc.array(tier), (cs, ts) => {
      const m = createFilterStateManager();
      m.setCountries(cs); m.setTiers(ts); m.setDateRange('2021-01', '2022-01');
      m.reset();
      expect(m.getState()).toEqual({ countries: [], tiers: [], dateRange: null });
    }));
  });

  it('getSnapshot is referentially stable between changes and new after one', () => {
    const m = createFilterStateManager();
    const a = m.getSnapshot();
    expect(m.getSnapshot()).toBe(a);
    m.toggleCountry('FR');
    expect(m.getSnapshot()).not.toBe(a);
  });
});

describe('applyFilters properties', () => {
  const rows = fc.array(fc.record({ country_code: code, subscription_tier: tier }), { minLength: 1 });
  it('union within a dimension, intersection across', () => {
    fc.assert(fc.property(rows, fc.array(code), fc.array(tier), (data, cs, ts) => {
      const out = applyFilters(data, { countries: cs, tiers: ts, dateRange: null });
      const expected = data.filter((r) => (!cs.length || cs.includes(r.country_code)) && (!ts.length || ts.includes(r.subscription_tier)));
      expect(out).toEqual(expected);
    }));
  });

  it('chip count is one per active value plus one for a date range', () => {
    expect(computeChipCount({ countries: ['FR', 'JP'], tiers: ['Free'], dateRange: ['2021-01', '2021-06'] })).toBe(4);
    expect(computeChipCount({ countries: [], tiers: [], dateRange: null })).toBe(0);
  });
});
