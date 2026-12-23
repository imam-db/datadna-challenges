import raw from '../generated/data.json';
import { compact, nameMargin } from './compact';
import type { DashboardData } from './types';
import * as v from './views';

const data = raw as unknown as DashboardData;
type Obj = Record<string, any>;
const builders = { liveRelease: v.liveRelease, tooYoung: v.tooYoung, byMonth: v.byMonth, byAge: v.byAge, seasonByYear: v.seasonByYear, adultCats: v.adultCats, lostDogs: v.lostDogs, sickOnArrival: v.sickOnArrival, waysOut: v.waysOut, behaviour: v.behaviour, longStays: v.longStays, arrivals: v.arrivals, inCare: v.inCare, cityCheck: v.cityCheck };
const views = Object.entries(builders).map(([name, f]) => [name, f(data)] as const);

/** Every value a chart draws, whatever the series type. */
function drawn(option: Obj): number[] {
  return option.series.flatMap((s: Obj) => s.data.flatMap((p: any) => (s.type === 'custom' ? p.slice(1) : [typeof p === 'object' ? p.value : p]))).filter((x: number) => Number.isFinite(x));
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

  it('draws each month of arrival once, July to November in the subject colour', () => {
    const [late, rest] = (v.byMonth(data).option as Obj).series;
    const shown = (s: Obj) => s.data.filter((p: number[]) => Number.isFinite(p[1])).map((p: number[]) => p[0] + 1);
    expect(shown(late)).toEqual([7, 8, 9, 10, 11]);
    expect([...shown(late), ...shown(rest)].sort((a, b) => a - b)).toEqual(Array.from({ length: 12 }, (_, i) => i + 1));
  });

  it('publishes totals only: no animal numbers, names, addresses or coordinates (ADR 0011)', () => {
    const text = JSON.stringify(raw);
    expect(text).not.toMatch(/"(animal_id|kennel_id|animal_name|crossing|latitude|longitude|geopoint|zip)"/);
    expect(text).not.toMatch(/\bA\d{6}\b|CA 9\d{4}| BLK /);
  });
});
