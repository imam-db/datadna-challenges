import raw from '../generated/data.json';
import { compact, nameMargin } from './compact';
import type { DashboardData } from './types';
import * as v from './views';

const data = raw as unknown as DashboardData;
type Obj = Record<string, any>;

describe('compact chart layout for narrow screens', () => {
  it('wraps category labels to their slot and keeps the input unchanged', () => {
    const view = v.tenureAtExit(data);
    const before = JSON.stringify(view.option);
    const o = compact(view.option, 300) as Obj;
    const x = (Array.isArray(o.xAxis) ? o.xAxis[0] : o.xAxis) as Obj;
    expect(x.axisLabel.interval).toBe(0);
    expect(x.axisLabel.overflow).toBe('break');
    expect(x.axisLabel.width).toBeLessThanOrEqual((300 - 48) / x.data.length);
    expect(JSON.stringify(view.option)).toBe(before);
  });

  it('drops to a smaller font when a word does not fit its slot', () => {
    const o = compact(v.ratingByPeriod(data).option, 300) as Obj;
    const x = (Array.isArray(o.xAxis) ? o.xAxis[0] : o.xAxis) as Obj;
    expect(x.axisLabel.rotate).toBeUndefined();
    expect(x.axisLabel).toMatchObject({ overflow: 'break', fontSize: 9 });
  });

  it('lets a long word borrow some width instead of splitting it', () => {
    const o = compact(v.ratingByPeriod(data).option, 293) as Obj;
    const x = (Array.isArray(o.xAxis) ? o.xAxis[0] : o.xAxis) as Obj;
    expect(x.axisLabel.width).toBeGreaterThanOrEqual(Math.ceil('Outstanding'.length * 5.0));
    expect(x.axisLabel.width).toBeLessThanOrEqual(((293 - 48) / 5) * 1.3);
    expect(x.axisLabel.formatter).toBeUndefined();
  });

  it('moves a side legend to one scrolling line at the top', () => {
    const o = compact(v.enpsByWave(data).option, 300) as Obj;
    const legend = o.legend[0];
    expect(legend).toMatchObject({ type: 'scroll', orient: 'horizontal', top: 0 });
    expect(o.grid[0].right).toBeLessThanOrEqual(16);
  });

  it('drops value labels when four bars share a group', () => {
    const four = compact(v.ratingByPeriod(data).option, 300) as Obj;
    expect(four.series.every((s: Obj) => !s.label?.show)).toBe(true);
    const two = compact(v.leaverTypesByPeriod(data).option, 300) as Obj;
    expect(two.series.every((s: Obj) => s.label.show)).toBe(true);
  });

  it('puts reference-line labels at the right end', () => {
    const o = compact(v.firstYearBySource(data).option, 360) as Obj;
    const labels = o.series.flatMap((s: Obj) => [s.markLine?.label, ...(s.markLine?.data ?? []).map((d: Obj) => d.label)]).filter(Boolean);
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
    expect(chart(['Leeds', 'York']).grid[0]).toMatchObject({ containLabel: false, left: 38, bottom: 34 });
    // Long names are truncated at 32% of the chart, so the room stops there too.
    const long = chart(['Kingston upon Thames High Street']);
    expect(long.grid[0].left).toBe(96 + 12);
    expect(long.yAxis[0].axisLabel).toMatchObject({ width: 96, overflow: 'truncate' });
  });

  it('every view still produces an option', () => {
    // Views are the exports that return { option, table }; helpers such as pp take other arguments.
    const views = Object.entries(v).filter(([name, f]) => typeof f === 'function' && !['pp', 'pct'].includes(name));
    expect(views.length).toBeGreaterThan(20);
    for (const [, f] of views) {
      const view = (f as unknown as (d: DashboardData) => v.View)(data);
      expect(() => compact(view.option, 340)).not.toThrow();
    }
  });
});
