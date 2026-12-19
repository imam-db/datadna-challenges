import { COLORS, type EChartsCoreOption } from './echarts';
import { pctValue, GRID, esc } from './common';
import type { CohortRow } from '../lib/types';

const WINDOWS = ['30d', '90d', '180d', '365d', '730d'] as const;

/** Signup-quarter x retention-window heatmap. Windows a cohort is too young for stay blank (the triangle). */
/**
 * Whether every signup in a quarter ('2023Q1') has had `days` days before the data ends ('2024-12-31').
 * The source writes 0 for windows a cohort has not reached yet; those must stay blank, not read as 0% retention.
 */
export function windowReached(quarter: string, days: number, dataEnd: string | undefined): boolean {
  const m = /^(\d{4})Q([1-4])$/.exec(quarter);
  if (!m || !dataEnd) return true;
  const quarterEnd = Date.UTC(Number(m[1]), Number(m[2]) * 3, 0); // day 0 of the next month = last day of the quarter
  return quarterEnd + days * 86_400_000 <= Date.parse(`${dataEnd}T00:00:00Z`);
}

export function retentionHeatmap(rows: CohortRow[], dataEnd?: string): EChartsCoreOption {
  const cells: [number, number, number][] = [];
  rows.forEach((r, y) => {
    WINDOWS.forEach((w, x) => {
      const v = r[`retention_${w}` as keyof CohortRow];
      if (typeof v === 'number' && windowReached(r.signup_quarter, parseInt(w, 10), dataEnd)) cells.push([x, y, v]);
    });
  });
  return {
    grid: { ...GRID, top: 8, bottom: 36 },
    tooltip: {
      formatter: (p: { value: [number, number, number] }) =>
        `${esc(rows[p.value[1]].signup_quarter)} cohort (${rows[p.value[1]].cohort_size} users)<br/>${WINDOWS[p.value[0]]} retention: <b>${p.value[2].toFixed(1)}%</b>`,
    },
    xAxis: { type: 'category', data: WINDOWS.map((w) => w.replace('d', ' days')), splitArea: { show: false }, position: 'top', axisLabel: { color: COLORS.muted } },
    yAxis: { type: 'category', data: rows.map((r) => r.signup_quarter), inverse: true, axisLabel: { color: COLORS.muted, interval: 0 } },
    visualMap: {
      min: 30, max: 100, calculable: false, orient: 'horizontal', left: 'center', bottom: 0, itemWidth: 10, itemHeight: 120,
      text: ['100%', '30%'], textStyle: { color: COLORS.muted },
      inRange: { color: ['#12261c', '#1f6b45', COLORS.accent] },
    },
    series: [{
      type: 'heatmap', data: cells, name: 'Retained', tooltip: { valueFormatter: pctValue },
      label: { show: true, formatter: (p: { value: [number, number, number] }) => `${Math.round(p.value[2])}`, color: '#06100b', fontSize: 10 },
      itemStyle: { borderColor: COLORS.surface, borderWidth: 2 },
    }],
  };
}
