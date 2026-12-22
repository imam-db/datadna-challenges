import raw from '../generated/data.json';
import { compact } from './compact';
import { siteResult } from './site';
import type { DashboardData } from './types';
import * as v from './views';

const data = raw as unknown as DashboardData;
type Obj = Record<string, any>;
const arr = (x: unknown): Obj[] => (Array.isArray(x) ? x : x ? [x] : []) as Obj[];
const average = { revenue: data.stores.site.revenue, rent: data.stores.estate.rent, staffing: data.stores.estate.staffing };
const views: [string, v.View][] = Object.entries(v)
  .filter(([name, f]) => typeof f === 'function' && !['gbp', 'label'].includes(name))
  .map(([name, f]) => [name, (f as (d: DashboardData, s: unknown) => v.View)(data, average)]);

describe('every chart view', () => {
  it('is found', () => expect(views.length).toBeGreaterThan(18));

  it.each(views)('%s has a full table and one value axis per grid', (_, view) => {
    expect(view.table.rows.length).toBeGreaterThan(1);
    for (const row of view.table.rows) expect(row).toHaveLength(view.table.columns.length);
    const o = view.option as Obj;
    // A scatter has a value axis each way; count the vertical ones.
    expect(arr(o.yAxis).filter((y) => y.type === 'value').length).toBeLessThanOrEqual(arr(o.grid).length || 1);
    expect(JSON.stringify(view.table)).not.toMatch(/NaN|undefined|null/);
  });

  it.each(views)('%s has a compact layout and leaves the option unchanged', (_, view) => {
    const before = JSON.stringify(view.option);
    expect(() => compact(view.option, 340)).not.toThrow();
    expect(JSON.stringify(view.option)).toBe(before);
  });
});

describe('intervals contain their estimates', () => {
  it('stores, regions, loyalty and calendar', () => {
    const pairs: [string, number, number[]][] = [
      ...data.stores.stores.flatMap((s): [string, number, number[]][] => [[s.store, s.profit, s.ci], [`${s.store} change`, s.change, s.change_ci]]),
      ...data.stores.regions.map((r): [string, number, number[]] => [r.region, r.margin, r.ci]),
      ...Object.entries(data.loyalty.links).map(([k, l]): [string, number, number[]] => [k, l.per_10pt, l.ci]),
      ...data.mix.trend.map((t): [string, number, number[]] => [t.stream, t.per_year, t.per_year_ci]),
      ...data.calendar.bank.map((b): [string, number, number[]] => [b.format, b.ratio, b.ci]),
      ['weekend', data.calendar.weekend.ratio, data.calendar.weekend.ratio_ci],
    ];
    for (const [name, x, [lo, hi]] of pairs) {
      expect(x, name).toBeGreaterThanOrEqual(lo);
      expect(x, name).toBeLessThanOrEqual(hi);
    }
  });
});

describe('what the titles claim', () => {
  const s = data.stores;
  it('stores: sales are noise, costs are not, three stores to review', () => {
    expect(s.spread.revenue.f).toBeLessThan(1.33);
    expect(s.spread.rent.f).toBeGreaterThan(100);
    expect(s.stores.filter((x) => x.ci[0] <= 0).map((x) => x.store)).toEqual(s.review);
    expect(s.review).toHaveLength(3);
    expect(s.quarters.map((q) => q.margin)).toEqual([...s.quarters.map((q) => q.margin)].sort((a, b) => b - a));
  });
  it('loyalty: no clear link with sales, and the interval ends below break-even', () => {
    const l = data.loyalty.links.revenue;
    expect(l.ci[0]).toBeLessThan(0);
    expect(l.ci[1]).toBeGreaterThan(0);
    expect(l.ci[1]).toBeLessThan(data.loyalty.programme.need_per_10pt);
  });
  it('mix: no stream has a clear trend', () => {
    for (const t of data.mix.trend) expect(t.per_year_ci[0] * t.per_year_ci[1]).toBeLessThan(0);
  });
  it('calendar: no month outside the band; best and worst are the same calendar month', () => {
    const c = data.calendar;
    expect(c.season.outside).toBe(0);
    expect(c.season.best.slice(5)).toBe(c.season.worst.slice(5));
    const [lo, hi] = c.weekend.hours_ratio_ci;
    expect(lo).toBeLessThan(1);
    expect(hi).toBeGreaterThan(1);
  });
});

describe('the new-site calculator', () => {
  const left = data.stores.site.left_pct;
  it('gives the estate its own profit at average sales and costs', () => {
    const r = siteResult(average, left);
    expect(Math.abs(r.profit - data.stores.estate.profit)).toBeLessThan(40); // 60.2% is rounded
    expect(r.margin).toBeCloseTo(data.stores.estate.margin, 0);
  });
  it('earns nothing at break-even sales and 20% at the highest rent it names', () => {
    const r = siteResult(average, left);
    expect(siteResult({ ...average, revenue: r.breakEven }, left).profit).toBeCloseTo(0, 5);
    expect(siteResult({ ...average, rent: r.rentFor20 }, left).margin).toBeCloseTo(20, 5);
  });
  it('names no rent when staffing alone is too high', () => {
    expect(siteResult({ revenue: 45000, rent: 2000, staffing: 32000 }, left).rentFor20).toBe(0);
  });
  it('draws the lines at the chosen sales', () => {
    const lines = (site: typeof average) => arr((v.siteMap(data, site).option as Obj).series).filter((s) => s.type === 'line');
    expect(lines(average)[0].data[0][1]).toBeCloseTo(data.stores.site.ceiling_20, -2);
    expect(lines({ ...average, revenue: 80000 })[0].data[0][1]).toBeGreaterThan(lines(average)[0].data[0][1]);
  });
});
