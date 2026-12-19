import { describe, expect, it } from 'vitest';
import * as fc from 'fast-check';
import { dataForPopulation, hasGenuineView, populationFromSearch, searchForPopulation } from './population';
import { TAB_IDS } from './router';
import type { DashboardData } from './types';
import generated from '../generated/data.json';

const DATA: DashboardData = {
  headline_numbers: { total_users: 100, fraud_flagged_users: 50, fraud_pct: 50, latest_total_mrr_usd: 8000 } as DashboardData['headline_numbers'],
  fraud_by_tier: [{ subscription_tier: 'Free', fraud_pct: 50 }],
  monthly_churn: [{ year_month: '2024-01', churn_count: 10 }],
  non_fraud: {
    headline_numbers: { total_users: 50, latest_total_mrr_usd: 4000 } as DashboardData['headline_numbers'],
    monthly_churn: [{ year_month: '2024-01', churn_count: 4 }],
  },
};

describe('population in the URL', () => {
  it('reads ?users=genuine and nothing else as genuine', () => {
    expect(populationFromSearch('?users=genuine')).toBe('genuine');
    expect(populationFromSearch('?users=all')).toBe('all');
    expect(populationFromSearch('')).toBe('all');
  });

  it('round-trips and keeps other parameters', () => {
    fc.assert(
      fc.property(fc.constantFrom('all' as const, 'genuine' as const), fc.constantFrom('', '?a=1', '?users=genuine&b=2'), (pop, search) => {
        const next = searchForPopulation(search, pop);
        expect(populationFromSearch(next)).toBe(pop);
        for (const [k, v] of new URLSearchParams(search)) if (k !== 'users') expect(new URLSearchParams(next).get(k)).toBe(v);
      }),
    );
  });
});

describe('dataForPopulation', () => {
  it('returns the full data for "all" and on the Fraud tab', () => {
    for (const tab of TAB_IDS) expect(dataForPopulation(DATA, 'all', tab)).toBe(DATA);
    expect(dataForPopulation(DATA, 'genuine', 'fraud')).toBe(DATA);
  });

  it('lays the non-fraud datasets over the full ones on other tabs, keeping fraud fields', () => {
    const view = dataForPopulation(DATA, 'genuine', 'revenue');
    expect(view.monthly_churn).toEqual([{ year_month: '2024-01', churn_count: 4 }]);
    expect(view.headline_numbers?.latest_total_mrr_usd).toBe(4000);
    expect(view.headline_numbers?.total_users).toBe(50);
    expect(view.headline_numbers?.fraud_pct).toBe(50);
    expect(view.fraud_by_tier).toBe(DATA.fraud_by_tier);
  });

  it('falls back to the full data when there is no non-fraud set', () => {
    const { non_fraud: _, ...plain } = DATA;
    expect(hasGenuineView(plain)).toBe(false);
    expect(dataForPopulation(plain, 'genuine', 'revenue')).toBe(plain);
  });
});

describe('committed data', () => {
  const data = generated as unknown as DashboardData;

  it('has a non-fraud set covering exactly the users without a fraud flag', () => {
    const all = data.headline_numbers!;
    const nf = data.non_fraud!.headline_numbers!;
    expect(nf.total_users).toBe(all.total_users - all.fraud_flagged_users);
    expect(Object.keys(nf).some((k) => k.startsWith('fraud_'))).toBe(false);
    expect(data.non_fraud).not.toHaveProperty('fraud_by_tier');
  });
});
