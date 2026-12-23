import raw from '../generated/data.json';
import { compact, nameMargin } from './compact';
import type { DashboardData } from './types';
import * as v from './views';

const data = raw as unknown as DashboardData;
type Obj = Record<string, any>;
const xAxis = (o: Obj) => (Array.isArray(o.xAxis) ? o.xAxis[0] : o.xAxis) as Obj;

describe('compact chart layout for narrow screens', () => {
  it('wraps category labels to their slot and keeps the input unchanged', () => {
    const view = v.waitsByYear(data);
    const before = JSON.stringify(view.option);
    const x = xAxis(compact(view.option, 300) as Obj);
    expect(x.axisLabel.interval).toBe(0);
    expect(x.axisLabel.overflow).toBe('break');
    expect(x.axisLabel.width).toBeLessThanOrEqual((300 - 48) / x.data.length);
    expect(JSON.stringify(view.option)).toBe(before);
  });

  it('drops to a smaller font when a word does not fit its slot', () => {
    // "Post-Pandemic" is wider than a quarter of a 200 px chart.
    const x = xAxis(compact(v.byPhase(data).option, 200) as Obj);
    expect(x.axisLabel.rotate).toBeUndefined();
    expect(x.axisLabel).toMatchObject({ overflow: 'break', fontSize: 9 });
  });

  it('leaves a quarterly axis to its own formatter', () => {
    const x = xAxis(compact(v.shockTrend(data).option, 300) as Obj);
    expect(x.axisLabel.overflow).toBeUndefined();
    expect(typeof x.axisLabel.formatter).toBe('function');
  });

  it('moves the legend to one scrolling line at the top', () => {
    const o = compact(v.nordicRecovery(data).option, 300) as Obj;
    expect(o.legend[0]).toMatchObject({ type: 'scroll', orient: 'horizontal', top: 0 });
    expect(o.grid[0].right).toBeLessThanOrEqual(16);
  });

  it('keeps value labels with two bars to a group', () => {
    const o = compact(v.byPhase(data).option, 300) as Obj;
    expect(o.series.every((s: Obj) => s.label.show)).toBe(true);
  });

  it('puts reference-line labels at the right end', () => {
    const o = compact(v.electiveRatios(data).option, 360) as Obj;
    const labels = o.series.map((s: Obj) => s.markLine?.label).filter(Boolean);
    expect(labels.length).toBeGreaterThan(0);
    expect(labels.every((l: Obj) => l.position === 'insideEndTop')).toBe(true);
  });

  it('gives the names of a wide horizontal chart a margin, and leaves other charts alone', () => {
    const across = { grid: { left: 8, containLabel: true }, yAxis: { type: 'category', data: ['Leeds'] } };
    expect((nameMargin(across) as Obj).grid).toEqual({ left: 20, containLabel: true });
    expect(across.grid.left).toBe(8);
    const upright = { grid: { left: 8 }, yAxis: { type: 'value' } };
    expect(nameMargin(upright)).toBe(upright);
  });

  it('gives the names of a horizontal chart room for the longest one', () => {
    const chart = (names: string[]) => compact({ grid: { left: 8, bottom: 8, containLabel: true }, xAxis: { type: 'value' }, yAxis: { type: 'category', data: names }, series: [] }, 300) as Obj;
    expect(chart(['Leeds', 'York']).grid[0]).toMatchObject({ containLabel: false, left: 42, bottom: 34 });
    // Long names are truncated at 32% of the chart, so the room stops there too.
    const long = chart(['Kingston upon Thames High Street']);
    expect(long.grid[0].left).toBe(96 + 16);
    expect(long.yAxis[0].axisLabel).toMatchObject({ width: 96, overflow: 'truncate' });
  });

  it('every view still produces an option', () => {
    // Views are the exports that take the data and return { option, table }; helpers take other arguments.
    const views = Object.entries(v).filter(([name, f]) => typeof f === 'function' && !['pct', 'shortRegion'].includes(name));
    expect(views.length).toBeGreaterThan(18);
    for (const [, f] of views) {
      // Country views also take a country; the others ignore the second argument.
      const view = (f as unknown as (d: DashboardData, c: unknown) => v.View)(data, data.by_country.countries[0]);
      expect(() => compact(view.option, 340)).not.toThrow();
    }
  });
});
