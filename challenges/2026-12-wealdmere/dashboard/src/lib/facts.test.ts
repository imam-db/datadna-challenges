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

  it('the survey, store and headcount claims hold', () => {
    // "the rota and pay statements moved most; the career statement moved least"
    const before = data.reset.questions.find((x) => x.group === 'Store' && x.wave === 'October 2024')!;
    const after = data.reset.questions.find((x) => x.group === 'Store' && x.wave === 'June 2026')!;
    const keys = ['q_rota_hours', 'q_fair_pay', 'q_career', 'q_manager', 'q_wellbeing'] as const;
    const moved = keys.map((k) => [k, after[k] - before[k]] as const).sort((a, b) => b[1] - a[1]);
    expect(moved.slice(0, 2).map(([k]) => k).sort()).toEqual(['q_fair_pay', 'q_rota_hours']);
    expect(moved.at(-1)![0]).toBe('q_career');
    expect(f.preChangeCorr).toBeLessThan(-0.5);
    // "stores hold about two thirds of the workforce", and the month-end check
    const last = data.turnover.headcount_monthly.at(-1)!;
    const total = ['Store', 'Distribution Centre', 'Contact Centre', 'Head Office'].reduce((s, t) => s + Number(last[t]), 0);
    expect(total).toBe(data.kpis.headcount);
    expect(Number(last.Store) / total).toBeGreaterThan(0.6);
    expect(Number(last.Store) / total).toBeLessThan(0.7);
    expect(data.method.length).toBeGreaterThanOrEqual(6);
    expect(data.caveats.map((c) => c.title)).toContain('Cause');
  });

  it('the performance and dismissal claims hold', () => {
    expect([f.storeTop.pre.top_leavers_per_year, f.storeTop.post.top_leavers_per_year]).toEqual([112, 71]);
    expect([f.storeInvoluntary.pre, f.storeInvoluntary.post]).toEqual([5.8, 5.3]);
    // "ratings barely predict who resigns": the rated range is narrow next to Not Yet Rated
    expect(f.ratedMax - f.ratedMin).toBeLessThan(6);
    expect(f.notYetRated).toBeGreaterThan(2 * f.ratedMax);
    // "dismissals did not rise", and the all-leaver gap is close to the voluntary one
    expect(f.storeInvoluntary.post).toBeLessThanOrEqual(f.storeInvoluntary.pre);
    expect(Math.abs(data.performance.involuntary.all_leaver_did_pp - data.reset.did_pp)).toBeLessThan(2);
    expect(data.performance.involuntary.failed_probation.pct).toBeLessThan(5);
  });

  it('spells small numbers as words', () => {
    expect(words(9)).toBe('nine');
    expect(words(12)).toBe('12');
  });
});
