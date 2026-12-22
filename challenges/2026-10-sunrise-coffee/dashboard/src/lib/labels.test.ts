import { describe, expect, it } from 'vitest';
import { directLabels } from './labels';

type Obj = Record<string, any>;
const lines = (): Obj => ({
  grid: { left: 8, right: 36, top: 44, bottom: 8 },
  legend: { top: 0, left: 0 },
  xAxis: { type: 'category', data: ['a', 'b'] },
  yAxis: { type: 'value' },
  series: [
    { name: 'United Kingdom', type: 'line', lineStyle: { color: '#f00' }, data: [1, 2] },
    { name: 'EU members', type: 'line', itemStyle: { color: '#00f' }, data: [2, 1] },
  ],
});

describe('directLabels (spec 2026-12-direct-labels)', () => {
  it('names the lines at their ends and drops the legend', () => {
    const input = lines();
    const out = directLabels(input, 800) as Obj;
    expect(out.legend).toBeUndefined();
    expect(out.series.map((s: Obj) => s.endLabel.show)).toEqual([true, true]);
    expect(out.series.map((s: Obj) => s.endLabel.color)).toEqual(['#f00', '#00f']);
    expect(out.series[0].endLabel.textBorderWidth).toBe(0);
    expect(out.grid[0].right).toBeGreaterThanOrEqual(Math.ceil('United Kingdom'.length * 6.2));
    expect(out.grid[0].top).toBe(20);
    expect(input.legend).toBeDefined();
    expect(input.series[0].endLabel).toBeUndefined();
  });

  it('keeps room for a value-axis name', () => {
    const o = lines();
    o.yAxis = { type: 'value', name: 'weeks' };
    expect((directLabels(o, 800) as Obj).grid[0].top).toBe(28);
  });

  it('leaves bars, mixed charts and a single line alone', () => {
    const bars = lines();
    bars.series.forEach((s: Obj) => (s.type = 'bar'));
    expect(directLabels(bars, 800)).toBe(bars);
    const mixed = lines();
    mixed.series[1].type = 'scatter';
    expect(directLabels(mixed, 800)).toBe(mixed);
    const one = lines();
    one.series = [one.series[0]];
    expect(directLabels(one, 800)).toBe(one);
  });

  it('keeps the legend when the names would not fit or the width is unknown', () => {
    const o = lines();
    expect(directLabels(o, 300)).toBe(o);
    expect(directLabels(o, 0)).toBe(o);
    const noLegend = lines();
    delete noLegend.legend;
    expect(directLabels(noLegend, 800)).toBe(noLegend);
  });
});

describe('spread', () => {
  it('pulls close line ends at least 13 px apart and keeps far ones where they are', async () => {
    const { spread } = await import('./labels');
    expect(spread([50, 52], 200)).toEqual([0, 11]);
    expect(spread([10, 100], 200)).toEqual([0, 0]);
    const dy = spread([198, 199, 200], 200);
    const ys = [198, 199, 200].map((y, i) => y + dy[i]).sort((a, b) => a - b);
    expect(ys[2]).toBeLessThanOrEqual(200);
    expect(ys[1] - ys[0]).toBeGreaterThanOrEqual(13);
    expect(ys[2] - ys[1]).toBeGreaterThanOrEqual(13);
  });

  it('nudges two lines that end at the same value apart', () => {
    const o = lines();
    o.series[1].data = [2, 2];
    o.series[0].data = [1, 2];
    const out = directLabels(o, 800, 260) as Obj;
    const [a, b] = out.series.map((s: Obj) => s.endLabel.offset[1]);
    expect(Math.abs(a - b)).toBeGreaterThanOrEqual(13);
  });
});
