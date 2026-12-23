import raw from '../generated/data.json';
import { COLORS } from '../charts/echarts';
import { compact } from './compact';
import { linked, storeAt } from './linked';
import { normalBelow, siteRange, siteResult } from './site';
import { mainPart, parts, rank, versus } from './store';
import type { DashboardData } from './types';
import * as v from './views';

const data = raw as unknown as DashboardData;
type Obj = Record<string, any>;
const arr = (x: unknown): Obj[] => (Array.isArray(x) ? x : x ? [x] : []) as Obj[];
const average = { revenue: data.stores.site.revenue, rent: data.stores.estate.rent, staffing: data.stores.estate.staffing };
const views: [string, v.View][] = Object.entries(v)
  .filter(([name, f]) => typeof f === 'function' && !['gbp', 'label'].includes(name))
  // The one-store views take a store; the calculator's map takes a site; the others ignore the second argument.
  .map(([name, f]) => [name, (f as (d: DashboardData, s: unknown) => v.View)(data, name.startsWith('storeP') || name === 'storeQuarters' ? data.stores.stores[0] : average)]);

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

describe('charts of stores are linked', () => {
  const stores = new Set(data.stores.stores.map((x) => x.store));
  const withMarks = views.filter(([, view]) => view.marks) as [string, v.View & { marks: NonNullable<v.View['marks']> }][];
  it('all eight of them', () => expect(withMarks.map(([n]) => n).sort()).toEqual(['adoptionSales', 'costProfit', 'memberShare', 'rentSales', 'salesRepeat', 'siteMap', 'storeProfits', 'yearChange'].sort()));
  it.each(withMarks)('%s: every mark is a store, drawn where the mark says', (_, view) => {
    const o = view.option as Obj;
    for (const m of view.marks) {
      expect(stores.has(m.store), m.store).toBe(true);
      const names = arr(o.yAxis)[0].data as string[] | undefined;
      if (names) expect(names[m.dataIndex]).toBe(m.store);
      const point = arr(o.series)[m.seriesIndex].data[m.dataIndex];
      expect(point).toBeDefined();
      expect(point.label?.show, m.store).not.toBe(false); // it would hide the name when the store is pointed at
      if (Array.isArray(point)) expect(point.every((x) => Number.isFinite(x)), m.store).toBe(true);
    }
    for (const row of view.table.rows) expect(stores.has(String(row[0]))).toBe(true);
  });
  it('finds the store under a mark or an axis name', () => {
    const marks = [{ store: 'Belfast Yard', seriesIndex: 1, dataIndex: 4 }];
    expect(storeAt(marks, { seriesIndex: 1, dataIndex: 4 })).toBe('Belfast Yard');
    expect(storeAt(marks, { seriesIndex: 0, dataIndex: 4 })).toBeNull();
    expect(storeAt(marks, { componentType: 'yAxis', value: 'Belfast Yard' })).toBe('Belfast Yard');
  });
  it('tells every listener until it leaves', () => {
    const seen: (string | null)[] = [];
    const off = linked.subscribe((x) => seen.push(x));
    linked.show('Belfast Yard');
    off();
    linked.show(null);
    expect(seen).toEqual(['Belfast Yard']);
  });
});

describe('one meaning per colour (ADR 0010)', () => {
  // Red and green are judgements: only where the finding makes one.
  const judged = ['costGroups', 'storeProfits', 'costProfit', 'yearChange', 'statusMonths', 'storeParts', 'siteMap'];
  it.each(views)('%s: no amber, and red or green only for a judgement', (name, view) => {
    const text = JSON.stringify(view.option);
    expect(text).not.toContain(COLORS.warn);
    if (!judged.includes(name)) expect(text.includes(COLORS.bad) || text.includes(COLORS.accent)).toBe(false);
    if (name !== 'mixQuarters') expect(text).not.toContain(COLORS.purple);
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
  it('summary: the money of each action follows from the averages', () => {
    const { actions: a, site, london_rest: lr } = data.stores;
    expect(Math.abs(a.london_fixed - lr.london.rent - lr.london.staffing)).toBeLessThan(2);
    expect(a.site_year).toBe((a.limit_profit - a.london_profit) * 12);
    expect(a.limit_profit / site.revenue).toBeCloseTo(0.2, 3);
    const [lo, hi] = data.calendar.hours.saving_half_ci;
    expect(data.calendar.hours.saving_half_year).toBeGreaterThan(lo);
    expect(data.calendar.hours.saving_half_year).toBeLessThan(hi);
  });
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

describe('one store against the average', () => {
  const s = data.stores;
  const find = (name: string) => s.stores.find((x) => x.store === name)!;
  it('sales, rent and staffing add up to the difference in profit for every store', () => {
    for (const x of s.stores) expect(Math.abs(parts(data, x).reduce((a, p) => a + p.effect, 0) - (x.profit - s.estate.profit)), x.store).toBeLessThan(4); // rounded pounds
    expect(s.split.left + s.split.rent + s.split.staffing).toBeCloseTo(100, 0);
  });
  it('quarters average to the store average', () => {
    for (const x of s.stores) expect(Math.abs(x.quarters.reduce((a, b) => a + b, 0) / 8 - x.profit), x.store).toBeLessThan(2);
  });
  it('names what sets the review stores apart', () => {
    expect(s.review.map((name) => mainPart(data, find(name)).key)).toEqual(['staffing', 'rent', 'staffing']);
    expect(s.review.map((name) => versus(data, find(name)))).toEqual(['below', 'below', 'below']);
  });
  it('ranks from the nearer end', () => {
    expect(rank(data, find('South London Corner'), 'staffing')).toBe('highest of 60');
    const cheapest = [...s.stores].sort((a, b) => a.rent - b.rent);
    expect(rank(data, cheapest[0], 'rent')).toBe('lowest of 60');
    expect(rank(data, cheapest[1], 'rent')).toBe('2nd lowest of 60');
  });
});

describe('the range of the calculator', () => {
  const sd = data.stores.site.profit_sd;
  it('knows the normal distribution', () => {
    expect(normalBelow(0)).toBeCloseTo(0.5, 6);
    expect(normalBelow(-1.96)).toBeCloseTo(0.025, 4);
    expect(normalBelow(1.96)).toBeCloseTo(0.975, 4);
  });
  it('centres on the profit, and a site that breaks even loses money half the time', () => {
    const r = siteRange(5000, sd);
    expect((r.low + r.high) / 2).toBeCloseTo(5000, 6);
    expect(siteRange(0, sd).lossMonths).toBeCloseTo(6, 5);
  });
  it('predicts the loss months the 60 stores had', () => {
    const { stores, estate } = data.stores;
    const predicted = stores.reduce((a, x) => a + siteRange(x.profit, sd).lossMonths / 12, 0) / stores.length;
    expect(Math.abs(predicted * 100 - estate.loss_months_pct)).toBeLessThan(1);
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
