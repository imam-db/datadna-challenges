import raw from '../generated/data.json';
import { compact, nameMargin } from './compact';
import { CUTOFFS, PROFILES, test as tryRules } from './rules';
import type { DashboardData } from './types';
import * as v from './views';

const data = raw as unknown as DashboardData;
type Obj = Record<string, any>;
const { compareRules, byShare, byGrade, byPurpose, byHome, profiles, priceBefore, priceAfter, refusedByHome, refusedByIncome, pastDefault, columnSpread, addedGroups } = v;
const builders = { compareRules, byShare, byGrade, byPurpose, byHome, profiles, priceBefore, priceAfter, refusedByHome, refusedByIncome, pastDefault, columnSpread, addedGroups, frontier: (d: DashboardData) => v.frontier(d, tryRules(d.rules, ['rent_share'])) };
const views = Object.entries(builders).map(([name, f]) => [name, f(data)] as const);

/** Every value a chart draws, whatever the series type; for a point, its height. */
function drawn(option: Obj): number[] {
  const value = (p: any) => (p !== null && typeof p === 'object' && !Array.isArray(p) ? p.value : p);
  return option.series.flatMap((s: Obj) => s.data.flatMap((p: any) => (s.type === 'custom' ? p.slice(1) : Array.isArray(value(p)) ? [value(p)[1]] : [value(p)]))).filter((x: number) => Number.isFinite(x));
}

describe('views', () => {
  it.each(views)('%s has rows as wide as its columns and no empty numbers', (_n, view) => {
    expect(view.table.rows.length).toBeGreaterThan(0);
    expect(new Set(view.table.columns).size).toBe(view.table.columns.length);
    for (const r of view.table.rows) {
      expect(r).toHaveLength(view.table.columns.length);
      expect(r.some((c) => typeof c === 'number' && !Number.isFinite(c))).toBe(false);
    }
  });

  it.each(views)('%s keeps its option unchanged when narrowed for a phone', (_n, view) => {
    const before = JSON.stringify(view.option);
    compact(view.option, 300);
    nameMargin(view.option);
    expect(JSON.stringify(view.option)).toBe(before);
  });

  it.each(views)('%s draws every value inside its axis', (_n, view) => {
    const o = view.option as Obj;
    const axis = o.yAxis.type === 'value' ? o.yAxis : o.xAxis;
    for (const x of drawn(o)) {
      expect(x).toBeGreaterThanOrEqual(axis.min ?? 0);
      if (axis.max !== undefined) expect(x).toBeLessThanOrEqual(axis.max);
    }
  });

  it('uses no judgement colours (ADR 0010)', () => {
    for (const [, view] of views) expect(JSON.stringify(view.option)).not.toMatch(/#39ff8f|#ff6b6b|#ffb74d/i);
  });

  it('gives every bar of a two-colour chart one colour', () => {
    for (const view of [v.byGrade(data), v.byHome(data), v.refusedByIncome(data), v.columnSpread(data)]) {
      const [a, b] = (view.option as Obj).series;
      a.data.forEach((x: number | null, i: number) => expect([x, b.data[i]].filter((n) => n !== null)).toHaveLength(1));
    }
  });

  it('puts every added column under every original one except age', () => {
    const rows = v.columnSpread(data).table.rows.filter((r) => r[0] !== 'Age');
    const added = rows.filter((r) => r[5] === 'Yes').map((r) => Number(r[3])), original = rows.filter((r) => r[5] === 'No').map((r) => Number(r[3]));
    expect(Math.max(...added)).toBeLessThan(Math.min(...original));
  });

  it('shows the reader’s own rules in the comparison, unless they are one of the two presets', () => {
    const names = (on: Parameters<typeof tryRules>[1]) => ((v.frontier(data, tryRules(data.rules, on)).option as Obj).series as Obj[]).map((s) => s.name);
    expect(names(['rent_share'])).toContain('Your rules');
    expect(names(PROFILES)).not.toContain('Your rules');
    expect(names(CUTOFFS)).not.toContain('Your rules');
  });

  it('publishes totals only: no client numbers', () => {
    expect(JSON.stringify(raw)).not.toMatch(/CUST_|client_id/i);
  });
});

describe('the rule tester', () => {
  it.each([['six profiles', PROFILES, data.rules.narrow], ['two cut-offs', CUTOFFS, data.rules.blunt], ['grades only', ['grade_cut'], data.rules.grade_only], ['size only', ['share_cut'], data.rules.share_only]] as const)('gives the analysis numbers for %s', (_n, on, want) => {
    const got = tryRules(data.rules, on);
    expect([got.refused, got.avoided, got.goodRefused, got.amountAvoided, got.amountGood]).toEqual([want.refused, want.avoided, want.good_refused, want.amount_avoided, want.amount_good]);
    expect(got.avoidedPct).toBeCloseTo(want.avoided_pct, 1);
    expect(got.leftPct).toBeCloseTo(want.left.pct, 1);
  });

  it('refuses no good borrower with any single profile, and nothing without a rule', () => {
    for (const p of PROFILES) expect(tryRules(data.rules, [p]).goodRefused).toBe(0);
    expect(tryRules(data.rules, [])).toMatchObject({ refused: 0, avoided: 0, avoidedPct: 0 });
  });

  it('has cells that add up to the whole file', () => {
    const sum = (i: number) => data.rules.cells.reduce((s, c) => s + c[i], 0);
    expect([sum(1), sum(2), sum(3), sum(4)]).toEqual([data.rules.total, data.rules.bad, data.rules.amount, data.rules.amount_bad]);
  });
});
