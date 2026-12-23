import raw from '../generated/data.json';
import { compact, nameMargin } from './compact';
import type { DashboardData } from './types';
import * as v from './views';

const data = raw as unknown as DashboardData;
type Obj = Record<string, any>;
const builders = { openedInTheirName: v.openedInTheirName, accountsAndCards: v.accountsAndCards, byState: v.byState, answers: v.answers, lateByWeek: v.lateByWeek, lateByProduct: v.lateByProduct, lateByMonth: v.lateByMonth, moneyBack: v.moneyBack, lowFunds: v.lowFunds, growth: v.growth, benefitCards: v.benefitCards, afterOrder: v.afterOrder, lottery: v.lottery, links: v.links };
const views = Object.entries(builders).map(([name, f]) => [name, f(data)] as const);

/** Every value a chart draws, whatever the series type. */
function drawn(option: Obj): number[] {
  return option.series.flatMap((s: Obj) => s.data.flatMap((p: any) => (s.type === 'custom' ? p.slice(1) : [p !== null && typeof p === 'object' ? p.value : p]))).filter((x: number) => Number.isFinite(x));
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

  it('gives every bar of a two-colour chart one colour: fees blue, the rest grey', () => {
    for (const view of [v.moneyBack(data), v.openedInTheirName(data), v.afterOrder(data), v.links(data)]) {
      const [a, b] = (view.option as Obj).series;
      a.data.forEach((x: number | null, i: number) => expect([x, b.data[i]].filter((n) => n !== null)).toHaveLength(1));
    }
    expect((v.moneyBack(data).option as Obj).series[0].data.filter((x: number | null) => x !== null)).toHaveLength(2);
  });

  it('marks the first alarm and the peak, four weeks apart', () => {
    const [late] = (v.lateByWeek(data).option as Obj).series;
    const marks = late.data.flatMap((x: any, i: number) => (typeof x === 'object' ? [[i, x.label.formatter]] : []));
    expect(marks.map((m: [number, string]) => m[1])).toEqual(['Alarm, 24 May', 'Peak, 21 Jun']);
    expect(marks[1][0] - marks[0][0]).toBe(4);
  });

  it('sorts subjects by how much they grew, and adds up to the whole rise', () => {
    const more = v.growth(data).table.rows.map((r) => Number(r[3]));
    expect(more).toEqual([...more].sort((a, b) => b - a));
    expect(more.reduce((a, b) => a + b, 0)).toBe(data.volume.total['2022'] - data.volume.total['2018']);
  });

  it('draws whole quarters only', () => {
    const rows = v.openedInTheirName(data).table.rows;
    expect([rows[0][0], rows[rows.length - 1][0]]).toEqual(['2017 Q3', '2023 Q2']);
    expect(rows).toHaveLength(24);
  });

  it('names every state and subject it draws', () => {
    for (const r of v.byState(data).table.rows) expect(String(r[0]).length).toBeGreaterThan(2);
    for (const r of v.moneyBack(data).table.rows) expect(String(r[0]).length).toBeLessThan(28);
  });

  it('publishes totals only: no complaint numbers and none of the invented companies (ADR 0011)', () => {
    expect(JSON.stringify(raw)).not.toMatch(/COMP-\d|complaint_id|Complaint ID/);
  });
});
