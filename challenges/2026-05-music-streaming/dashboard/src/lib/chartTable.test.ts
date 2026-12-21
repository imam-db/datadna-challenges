import { describe, expect, it } from 'vitest';
import * as fc from 'fast-check';
import { chartTable, plainNumber } from './chartTable';
import { fmtCompact, fmtCurrency0, pctValue, yearTick } from '../charts/common';

describe('chartTable', () => {
  it('vertical bars: a row per category, a column per series, months named', () => {
    const t = chartTable({
      xAxis: { type: 'category', data: ['2024-01', '2024-02'], axisLabel: { formatter: yearTick } },
      yAxis: { type: 'value' },
      series: [{ type: 'bar', name: 'New', data: [1200, { value: 3 }] }, { type: 'line', name: 'MRR', data: [10.5, null] }],
    })!;
    expect(t.columns).toEqual(['Month', 'New', 'MRR']);
    expect(t.rows).toEqual([['2024-01', '1,200', '10.5'], ['2024-02', '3', '–']]);
  });

  it('horizontal bars read top to bottom, as drawn', () => {
    const t = chartTable({
      xAxis: { type: 'value' },
      yAxis: { type: 'category', data: ['last', 'first'] },
      series: [{ type: 'bar', data: [1, 2] }],
    })!;
    expect(t.columns).toEqual(['Category', 'Value']);
    expect(t.rows.map((r) => r[0])).toEqual(['first', 'last']);
    const inverse = chartTable({ xAxis: { type: 'value' }, yAxis: { type: 'category', inverse: true, data: ['a', 'b'] }, series: [{ type: 'bar', data: [1, 2] }] })!;
    expect(inverse.rows.map((r) => r[0])).toEqual(['a', 'b']);
  });

  it('two value axes: each series takes the unit of its own axis, with exact values', () => {
    const t = chartTable({
      xAxis: { type: 'category', data: ['A'] },
      yAxis: [{ type: 'value', axisLabel: { formatter: fmtCurrency0 } }, { type: 'value', axisLabel: { formatter: (v: number) => `${(v * 100).toFixed(0)}%` } }],
      series: [{ type: 'bar', name: 'MRR', data: [5.128] }, { type: 'line', name: 'Churn', yAxisIndex: 1, data: [0.3856] }],
    })!;
    expect(t.rows[0]).toEqual(['A', '$5.13', '38.6%']);
  });

  it('formatter order: series tooltip, then chart tooltip, then axis; compact ticks are skipped', () => {
    const base = { xAxis: { type: 'category', data: ['A'] }, yAxis: { type: 'value', axisLabel: { formatter: '{value}%' } } };
    expect(chartTable({ ...base, series: [{ type: 'bar', data: [12.34] }] })!.rows[0][1]).toBe('12.3%');
    expect(chartTable({ ...base, tooltip: { valueFormatter: (v: number) => `~${v}` }, series: [{ type: 'bar', data: [2] }] })!.rows[0][1]).toBe('~2');
    expect(chartTable({ ...base, tooltip: { valueFormatter: () => 'x' }, series: [{ type: 'bar', tooltip: { valueFormatter: pctValue }, data: [2] }] })!.rows[0][1]).toBe('2.0%');
    const compact = chartTable({ xAxis: { type: 'category', data: ['A'] }, yAxis: { type: 'value', axisLabel: { formatter: fmtCompact } }, series: [{ type: 'bar', data: [12345] }] })!;
    expect(compact.rows[0][1]).toBe('12,345');
  });

  it('heatmap: a row per y category; a one-row strip becomes one column', () => {
    const grid = chartTable({
      xAxis: { type: 'category', data: ['30d', '90d'] },
      yAxis: { type: 'category', data: ['Q1', 'Q2'] },
      series: [{ type: 'heatmap', tooltip: { valueFormatter: pctValue }, data: [[0, 0, 90], [1, 0, 80], [0, 1, 95]] }],
    })!;
    expect(grid).toEqual({ columns: ['', '30d', '90d'], rows: [['Q1', '90.0%', '80.0%'], ['Q2', '95.0%', '–']] });
    const strip = chartTable({ xAxis: { type: 'category', data: ['0', '1'] }, yAxis: { type: 'category', data: ['Fraud share'] }, series: [{ type: 'heatmap', data: [[0, 0, 1], [1, 0, 2]] }] })!;
    expect(strip).toEqual({ columns: ['Category', 'Fraud share'], rows: [['0', '1'], ['1', '2']] });
  });

  it('pie and sankey', () => {
    expect(chartTable({ series: [{ type: 'pie', name: 'Share', data: [{ name: 'Free', value: 30 }] }] })).toEqual({ columns: ['Category', 'Share'], rows: [['Free', '30']] });
    expect(chartTable({ series: [{ type: 'sankey', links: [{ source: 'Free', target: 'Premium', value: 574 }] }] })).toEqual({ columns: ['From', 'To', 'Value'], rows: [['Free', 'Premium', '574']] });
  });

  it('gives no table for shapes it does not know', () => {
    expect(chartTable(null)).toBeNull();
    expect(chartTable({ series: [] })).toBeNull();
    expect(chartTable({ xAxis: { type: 'value' }, yAxis: { type: 'value' }, series: [{ type: 'bar', data: [[1, 2]] }] })).toBeNull();
    expect(chartTable({ xAxis: { type: 'category', data: ['A'] }, yAxis: { type: 'value' }, series: [{ type: 'scatter', data: [1] }] })).toBeNull();
  });

  it('every row has as many cells as there are columns (property)', () => {
    fc.assert(fc.property(
      fc.array(fc.string({ minLength: 1, maxLength: 5 }), { minLength: 1, maxLength: 8 }),
      fc.array(fc.array(fc.option(fc.double({ noNaN: true, min: -1e6, max: 1e6 })), { maxLength: 10 }), { minLength: 1, maxLength: 4 }),
      fc.boolean(),
      (labels, datas, horizontal) => {
        const cat = { type: 'category', data: labels };
        const val = { type: 'value' };
        const t = chartTable({ xAxis: horizontal ? val : cat, yAxis: horizontal ? cat : val, series: datas.map((d) => ({ type: 'bar', data: d })) })!;
        expect(t.rows).toHaveLength(labels.length);
        for (const r of t.rows) expect(r).toHaveLength(t.columns.length);
      },
    ));
  });

  it('plain numbers: separators, at most two decimals, three below 1', () => {
    expect(plainNumber(1234567)).toBe('1,234,567');
    expect(plainNumber(12.3456)).toBe('12.35');
    expect(plainNumber(0.12345)).toBe('0.123');
  });
});

describe('two panels instead of two value axes (spec 2026-12-sparklines-panels-intervals)', () => {
  it('a two-panel chart still gives one table with both measures, each in its own format', async () => {
    const { twoPanels } = await import('./panels');
    const option: Record<string, unknown> = {
      tooltip: { trigger: 'axis' },
      ...twoPanels(['0', '1'],
        { name: 'Share of sessions', yAxis: { axisLabel: { formatter: (v: number) => `${v}%` } }, series: [{ name: 'Session share', type: 'bar', data: [4.2, 3.1] }] },
        { name: 'Skip rate', yAxis: { axisLabel: { formatter: (v: number) => `${(v * 100).toFixed(0)}%` } }, series: [{ name: 'Skip rate', type: 'line', data: [0.12, 0.2] }] }),
    };
    expect(option.grid).toHaveLength(2);
    const t = chartTable(option)!;
    expect(t.columns).toEqual(['Category', 'Session share', 'Skip rate']);
    expect(t.rows).toHaveLength(2);
  });

  it('no tab draws two value axes on one plot', async () => {
    const files = import.meta.glob('../tabs/*.tsx', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
    expect(Object.keys(files).length).toBeGreaterThan(3);
    for (const [name, src] of Object.entries(files)) expect([name, /yAxisIndex:\s*1/.test(src)]).toEqual([name, false]);
  });
});
