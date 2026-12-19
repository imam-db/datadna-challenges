import { describe, it, expect } from 'vitest';
import { applyFilters, detectFilterDimensions } from '../src/filters.js';

describe('applyFilters', () => {
  const dataset = [
    { country: 'US', subscription_tier: 'Premium', year_month: '2021-01', revenue: 100 },
    { country: 'US', subscription_tier: 'Free', year_month: '2021-02', revenue: 0 },
    { country: 'UK', subscription_tier: 'Premium', year_month: '2021-03', revenue: 90 },
    { country: 'UK', subscription_tier: 'Family', year_month: '2021-04', revenue: 150 },
    { country: 'DE', subscription_tier: 'Free', year_month: '2022-01', revenue: 0 },
    { country: 'DE', subscription_tier: 'Premium', year_month: '2022-06', revenue: 80 },
  ];

  const emptyState = { countries: [], tiers: [], dateRange: null };

  describe('returns full dataset when all filters are empty', () => {
    it('returns all rows with empty state', () => {
      const result = applyFilters(dataset, emptyState);
      expect(result).toEqual(dataset);
    });

    it('returns same reference when no filtering needed', () => {
      const result = applyFilters(dataset, emptyState);
      expect(result).toBe(dataset);
    });
  });

  describe('country filtering (union within dimension)', () => {
    it('filters by single country', () => {
      const state = { countries: ['US'], tiers: [], dateRange: null };
      const result = applyFilters(dataset, state);
      expect(result).toHaveLength(2);
      expect(result.every((r) => r.country === 'US')).toBe(true);
    });

    it('filters by multiple countries (OR within dimension)', () => {
      const state = { countries: ['US', 'UK'], tiers: [], dateRange: null };
      const result = applyFilters(dataset, state);
      expect(result).toHaveLength(4);
      expect(result.every((r) => ['US', 'UK'].includes(r.country))).toBe(true);
    });

    it('returns empty array when country not in dataset', () => {
      const state = { countries: ['JP'], tiers: [], dateRange: null };
      const result = applyFilters(dataset, state);
      expect(result).toHaveLength(0);
    });
  });

  describe('tier filtering (union within dimension)', () => {
    it('filters by single tier', () => {
      const state = { countries: [], tiers: ['Premium'], dateRange: null };
      const result = applyFilters(dataset, state);
      expect(result).toHaveLength(3);
      expect(result.every((r) => r.subscription_tier === 'Premium')).toBe(true);
    });

    it('filters by multiple tiers (OR within dimension)', () => {
      const state = { countries: [], tiers: ['Free', 'Family'], dateRange: null };
      const result = applyFilters(dataset, state);
      expect(result).toHaveLength(3);
      expect(result.every((r) => ['Free', 'Family'].includes(r.subscription_tier))).toBe(true);
    });
  });

  describe('date range filtering', () => {
    it('filters by date range (inclusive)', () => {
      const state = { countries: [], tiers: [], dateRange: ['2021-01', '2021-04'] };
      const result = applyFilters(dataset, state);
      expect(result).toHaveLength(4);
      expect(result.every((r) => r.year_month >= '2021-01' && r.year_month <= '2021-04')).toBe(true);
    });

    it('filters with tight date range', () => {
      const state = { countries: [], tiers: [], dateRange: ['2022-01', '2022-01'] };
      const result = applyFilters(dataset, state);
      expect(result).toHaveLength(1);
      expect(result[0].year_month).toBe('2022-01');
    });

    it('returns empty when date range excludes all rows', () => {
      const state = { countries: [], tiers: [], dateRange: ['2025-01', '2025-12'] };
      const result = applyFilters(dataset, state);
      expect(result).toHaveLength(0);
    });
  });

  describe('intersection across dimensions (AND)', () => {
    it('applies country AND tier together', () => {
      const state = { countries: ['US'], tiers: ['Premium'], dateRange: null };
      const result = applyFilters(dataset, state);
      expect(result).toHaveLength(1);
      expect(result[0]).toEqual(dataset[0]);
    });

    it('applies country AND tier AND dateRange together', () => {
      const state = { countries: ['UK'], tiers: ['Premium'], dateRange: ['2021-01', '2021-12'] };
      const result = applyFilters(dataset, state);
      expect(result).toHaveLength(1);
      expect(result[0].country).toBe('UK');
      expect(result[0].subscription_tier).toBe('Premium');
      expect(result[0].year_month).toBe('2021-03');
    });

    it('returns empty when AND combination matches nothing', () => {
      const state = { countries: ['DE'], tiers: ['Family'], dateRange: null };
      const result = applyFilters(dataset, state);
      expect(result).toHaveLength(0);
    });

    it('union within + intersection across: multiple countries AND multiple tiers', () => {
      const state = { countries: ['US', 'DE'], tiers: ['Free'], dateRange: null };
      const result = applyFilters(dataset, state);
      expect(result).toHaveLength(2);
      expect(result.every((r) => ['US', 'DE'].includes(r.country) && r.subscription_tier === 'Free')).toBe(true);
    });
  });

  describe('datasets without filter columns', () => {
    const noFilterDataset = [
      { hour: 0, sessions: 100 },
      { hour: 1, sessions: 80 },
      { hour: 2, sessions: 60 },
    ];

    it('returns full dataset when no filter columns exist', () => {
      const state = { countries: ['US'], tiers: ['Premium'], dateRange: ['2021-01', '2021-12'] };
      const result = applyFilters(noFilterDataset, state);
      expect(result).toEqual(noFilterDataset);
    });
  });

  describe('partial filter column support', () => {
    const countryOnlyDataset = [
      { country: 'US', revenue: 100 },
      { country: 'UK', revenue: 90 },
      { country: 'DE', revenue: 80 },
    ];

    it('applies only the dimension the dataset supports', () => {
      const state = { countries: ['US'], tiers: ['Premium'], dateRange: null };
      const result = applyFilters(countryOnlyDataset, state);
      // Only country filter applies since there's no tier column
      expect(result).toHaveLength(1);
      expect(result[0].country).toBe('US');
    });
  });

  describe('filterDimensions parameter', () => {
    it('restricts filtering to specified dimensions only', () => {
      const state = { countries: ['US'], tiers: ['Premium'], dateRange: null };
      // Only apply country filter, ignore tier even though column exists
      const result = applyFilters(dataset, state, ['country']);
      expect(result).toHaveLength(2);
      expect(result.every((r) => r.country === 'US')).toBe(true);
    });

    it('ignores dimensions not in filterDimensions', () => {
      const state = { countries: ['US'], tiers: ['Premium'], dateRange: ['2021-01', '2021-12'] };
      // Only apply dateRange
      const result = applyFilters(dataset, state, ['dateRange']);
      expect(result).toHaveLength(4);
      expect(result.every((r) => r.year_month >= '2021-01' && r.year_month <= '2021-12')).toBe(true);
    });
  });

  describe('alternative column names', () => {
    it('recognizes country_code column', () => {
      const data = [
        { country_code: 'US', value: 1 },
        { country_code: 'UK', value: 2 },
      ];
      const state = { countries: ['US'], tiers: [], dateRange: null };
      const result = applyFilters(data, state);
      expect(result).toHaveLength(1);
      expect(result[0].country_code).toBe('US');
    });

    it('recognizes country_name column', () => {
      const data = [
        { country_name: 'United States', value: 1 },
        { country_name: 'United Kingdom', value: 2 },
      ];
      const state = { countries: ['United States'], tiers: [], dateRange: null };
      const result = applyFilters(data, state);
      expect(result).toHaveLength(1);
    });

    it('recognizes tier column', () => {
      const data = [
        { tier: 'Premium', value: 1 },
        { tier: 'Free', value: 2 },
      ];
      const state = { countries: [], tiers: ['Premium'], dateRange: null };
      const result = applyFilters(data, state);
      expect(result).toHaveLength(1);
      expect(result[0].tier).toBe('Premium');
    });

    it('recognizes date column', () => {
      const data = [
        { date: '2021-01-15', value: 1 },
        { date: '2022-06-20', value: 2 },
      ];
      const state = { countries: [], tiers: [], dateRange: ['2021-01-01', '2021-12-31'] };
      const result = applyFilters(data, state);
      expect(result).toHaveLength(1);
      expect(result[0].date).toBe('2021-01-15');
    });
  });

  describe('edge cases', () => {
    it('handles empty dataset', () => {
      const state = { countries: ['US'], tiers: [], dateRange: null };
      const result = applyFilters([], state);
      expect(result).toEqual([]);
    });

    it('handles null dataset', () => {
      const state = { countries: ['US'], tiers: [], dateRange: null };
      const result = applyFilters(null, state);
      expect(result).toEqual([]);
    });

    it('handles undefined dataset', () => {
      const state = { countries: ['US'], tiers: [], dateRange: null };
      const result = applyFilters(undefined, state);
      expect(result).toEqual([]);
    });
  });
});

describe('detectFilterDimensions', () => {
  it('detects all three dimensions', () => {
    const dataset = [{ country: 'US', subscription_tier: 'Premium', year_month: '2021-01' }];
    const dims = detectFilterDimensions(dataset);
    expect(dims).toEqual({ country: 'country', tier: 'subscription_tier', date: 'year_month' });
  });

  it('detects alternative column names', () => {
    const dataset = [{ country_code: 'US', tier: 'Free', date: '2021-01-15' }];
    const dims = detectFilterDimensions(dataset);
    expect(dims).toEqual({ country: 'country_code', tier: 'tier', date: 'date' });
  });

  it('returns null for missing dimensions', () => {
    const dataset = [{ hour: 0, sessions: 100 }];
    const dims = detectFilterDimensions(dataset);
    expect(dims).toEqual({ country: null, tier: null, date: null });
  });

  it('handles empty dataset', () => {
    const dims = detectFilterDimensions([]);
    expect(dims).toEqual({ country: null, tier: null, date: null });
  });

  it('handles null dataset', () => {
    const dims = detectFilterDimensions(null);
    expect(dims).toEqual({ country: null, tier: null, date: null });
  });
});
