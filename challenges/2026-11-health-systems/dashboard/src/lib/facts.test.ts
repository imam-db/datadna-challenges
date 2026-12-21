import raw from '../generated/data.json';
import { facts, listOf, words } from './facts';
import type { DashboardData } from './types';

const data = raw as unknown as DashboardData;

describe('facts quoted in the chart descriptions', () => {
  const f = facts(data);

  it('match the findings report', () => {
    expect(f.icuSmallest.country).toBe('Australia');
    expect(f.icuLargest.country).toBe('Egypt');
    expect(f.recoveryPeak).toHaveLength(6);
    expect(f.recoveryPeak).toContain('Norway');
    expect(Math.round(f.respiratoryRisePct)).toBe(20);
    expect(f.edLowest.quarter).toBe('2022 Q3');
    expect(f.highest.country).toBe('France');
    expect(f.h2Max).toBeLessThan(1.15);
    expect(f.uk2024.uk_to_eu).toBeCloseTo(1.35, 2);
    expect(f.uk2019.uk_to_eu).toBeLessThan(1);
    expect([f.vacancyRatioFirst, f.vacancyRatioLast]).toEqual([1.47, 1.9]);
    expect(f.burnUk2022 - f.burnUk2024).toBeLessThan(f.burnHi2022 - f.burnHi2024);
    expect(f.cancerLow.falls_every_year).toBe(true);
    expect(f.cheapestEu).toEqual(['Spain', 'Italy']);
    expect(f.excessBelow).toEqual(['Mexico']);
    expect(f.excessHighest.country).toBe('Japan');
    expect([f.excessUkRank, f.excessUk]).toEqual([5, 15.1]);
    expect(f.excessLast).toMatchObject({ quarter: '2024 Q4', excess: 5.9 });
    expect(f.beveridgeUk).toBe(1.99);
    expect(f.beveridgeFastest.vs_2019).toBe(1.01);
    expect(f.regionsMaxCountries.sort()).toEqual(['United Kingdom', 'United States']);
  });

  it('throws when a value is missing rather than printing a wrong number', () => {
    const broken = { ...data, electives: { ...data.electives, uk_eu_by_year: [] } } as DashboardData;
    expect(() => facts(broken)).toThrow(/missing/);
  });

  it('writes lists and small numbers as words', () => {
    expect(listOf(['A', 'B', 'C'])).toBe('A, B and C');
    expect(listOf(['A'])).toBe('A');
    expect(words(6)).toBe('six');
    expect(words(12)).toBe('12');
  });
});
