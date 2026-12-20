// Opportunity sizing (spec docs/specs/2026-05-opportunities.md).
import { describe, expect, it } from 'vitest';
import * as fc from 'fast-check';
import raw from '../generated/data.json';
import type { DashboardData } from './types';
import type { Selection } from './cubes';
import { dataForPopulation } from './population';
import { fraudLever, marketLever, retentionLever, upgradeLever } from './opportunities';

const data = raw as unknown as DashboardData;
const none: Selection = { countries: [], tiers: [], dateRange: null, population: 'all' };
const near = (a: number, b: number, eps: number) => expect(Math.abs(a - b)).toBeLessThanOrEqual(eps);

describe('levers without filters reproduce the findings', () => {
  it('paid cancellations in 2024: 63, $60 of MRR a month, 50 came back, $12.91 a month did not', () => {
    const r = retentionLever(data, none, 25)!;
    expect(r.months).toBe(12);
    near(r.monthlyCancellations, 63 / 12, 1e-9);
    near(r.monthlyMrrLost, 60.36, 0.01);
    expect(r.cameBack).toBe(50);
    near(r.monthlyMrrNotBack!, 12.91, 0.01);
    near(r.kept, 12 * 0.25 * r.monthlyMrrNotBack!, 1e-9);
    near(r.kept, 38.7, 0.1);
  });

  it('without flagged users: $13.74 cancelled a month, $5 not back', () => {
    const g = dataForPopulation(data, 'genuine', 'opportunities');
    const r = retentionLever(g, { ...none, population: 'genuine' }, 25)!;
    near(r.monthlyMrrLost, 13.74, 0.01);
    expect(r.cameBack).toBe(10);
    near(r.monthlyMrrNotBack!, 5, 0.01);
  });

  it('light Free listeners at 60%: about 24 more paying users, about $300', () => {
    const u = upgradeLever(data, none, 60)!;
    expect(u.lightFreeUsers).toBe(232);
    near(u.extraUsers, 24, 0.5);
    near(u.gain, 300, 5);
  });

  it('weakest markets are the UK and Japan, about $12 a point each', () => {
    const m = marketLever(data, none, 1)!;
    expect(m.markets.map((x) => x.code)).toEqual(['GB', 'JP']);
    near(m.gain / 2, 12, 0.5);
  });

  it('flagged MRR is $4,032, half of MRR', () => {
    const f = fraudLever(data, none)!;
    near(f.flaggedMrr, 4031.77, 0.01);
    near(f.share!, 0.495, 0.001);
  });

  it('without flagged users the upgrade lever uses their own conversion table', () => {
    const g = dataForPopulation(data, 'genuine', 'opportunities');
    const u = upgradeLever(g, { ...none, population: 'genuine' }, 60)!;
    expect(u.lightFreeUsers).toBe(data.non_fraud!.free_conversion!.light_free_users);
  });
});

describe('levers grow with their assumption (property)', () => {
  const sel = fc.record({
    countries: fc.subarray(['AU', 'BR', 'CA', 'DE', 'FR', 'GB', 'JP', 'MX', 'SE', 'US']),
    tiers: fc.subarray(['Free', 'Premium', 'Family']),
    population: fc.constantFrom<'all' | 'genuine'>('all', 'genuine'),
    dateRange: fc.constantFrom<[string, string] | null>(null, ['2023-01', '2023-12'], ['2022-06', '2024-03']),
  });

  it('zero at a zero assumption, never negative, monotone', () => {
    fc.assert(fc.property(sel, fc.integer({ min: 0, max: 50 }), fc.integer({ min: 0, max: 50 }), (s, a, b) => {
      const [lo, hi] = a <= b ? [a, b] : [b, a];
      expect(retentionLever(data, s, 0)!.kept).toBeCloseTo(0, 9);
      expect(marketLever(data, s, 0)!.gain).toBe(0);
      expect(retentionLever(data, s, lo)!.kept).toBeLessThanOrEqual(retentionLever(data, s, hi)!.kept + 1e-9);
      expect(marketLever(data, s, lo / 5)!.gain).toBeLessThanOrEqual(marketLever(data, s, hi / 5)!.gain + 1e-9);
      const today = upgradeLever(data, s, 0)!.currentPct;
      expect(upgradeLever(data, s, today)!.gain).toBe(0); // today's rate, or below, adds nothing
      expect(upgradeLever(data, s, 40 + lo)!.gain).toBeLessThanOrEqual(upgradeLever(data, s, 40 + hi)!.gain + 1e-9);
      for (const v of [retentionLever(data, s, hi)!.kept, marketLever(data, s, hi / 5)!.gain, fraudLever(data, s)!.flaggedMrr]) {
        expect(Number.isFinite(v)).toBe(true);
      }
    }), { numRuns: 40 });
  });

  it("the upgrade lever narrows to a market and values upgrades at that market's paid MRR", () => {
    const fr = upgradeLever(data, { ...none, countries: ['FR'] }, 60)!;
    const all = upgradeLever(data, none, 60)!;
    expect(fr.followsFilters).toBe(true);
    expect(fr.lightFreeUsers).toBeLessThan(all.lightFreeUsers);
    expect(fr.gain).toBeLessThan(all.gain);
  });
});
