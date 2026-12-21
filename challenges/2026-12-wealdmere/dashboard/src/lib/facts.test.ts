import raw from '../generated/data.json';
import { facts, words } from './facts';
import type { DashboardData } from './types';

const data = raw as unknown as DashboardData;
const f = facts(data);
const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
};

describe('facts quoted in the chart descriptions', () => {
  it('match the findings report', () => {
    expect([f.storesFell, f.storeCount]).toEqual([50, 60]);
    expect([f.enpsBefore, f.enpsAfter]).toEqual([-11.3, 7.2]);
    expect(f.underThreeMonths).toBe(521);
    expect(f.referralAcceptance).toBe(91.9);
    expect(f.dcNight).toBe(5.8);
    expect(data.reset.value.avoided_per_year).toBe(287);
    expect([f.storeFirstYear.pre, f.storeFirstYear.post]).toEqual([79.3, 51.6]);
    expect([f.store1824.pre, f.store1824.post]).toEqual([72.3, 39.2]);
  });

  it('the wording around them still holds', () => {
    // "the stores that rose are mostly small stores"
    const all = data.reset.per_store;
    const risers = all.filter((s) => s.change > 0);
    const smallRisers = risers.filter((s) => s.headcount < median(all.map((s) => s.headcount)));
    expect(smallRisers.length * 2).toBeGreaterThan(risers.length);
    // "the biggest falls were in stores that had the highest turnover before"
    const byChange = [...all].sort((a, b) => a.change - b.change);
    expect(median(byChange.slice(0, 10).map((s) => s.pre))).toBeGreaterThan(median(all.map((s) => s.pre)));
    // "musculoskeletal and mental health are half of days lost"
    const top2 = data.absence.reasons.slice(0, 2);
    expect(top2.map((x) => x.reason).sort()).toEqual(['Mental Health', 'Musculoskeletal']);
    expect(top2.reduce((s, x) => s + x.share_pct, 0)).toBeGreaterThan(45);
    // "the first quarter is the highest in every year; the third is the lowest"
    for (const y of [2024, 2025, 2026]) {
      const q = data.absence.by_year_quarter.filter((x) => x.year === y);
      expect(q.reduce((a, b) => (b.rate_pct > a.rate_pct ? b : a)).quarter).toBe(1);
    }
    expect(data.absence.by_quarter.reduce((a, b) => (b.rate_pct < a.rate_pct ? b : a)).quarter).toBe(3);
    // "career progression is now the main reason"
    const post = [...data.reset.store_reasons].sort((a, b) => b.post_n - a.post_n)[0];
    expect(post.reason).toBe('Career Progression');
    // "young colleagues now leave fastest outside stores"
    expect(f.cmp1824.post).toBeGreaterThan(f.store1824.post);
    // "speed barely differs between channels"
    expect(f.fillDaysMax - f.fillDaysMin).toBeLessThanOrEqual(5);
  });

  it('spells small numbers as words', () => {
    expect(words(9)).toBe('nine');
    expect(words(12)).toBe('12');
  });
});
