import { COLORS, type EChartsCoreOption } from './echarts';
import { GRID, esc } from './common';
import type { CohortRow } from '../lib/types';

const WINDOWS = ['30d', '90d', '180d', '365d', '730d'] as const;

/** Signup-quarter x retention-window heatmap. Windows a cohort is too young for stay blank (the triangle). */
export function retentionHeatmap(rows: CohortRow[]): EChartsCoreOption {
  const cells: [number, number, number][] = [];
  rows.forEach((r, y) => {
    WINDOWS.forEach((w, x) => {
      const v = r[`retention_${w}` as keyof CohortRow];
      if (typeof v === 'number') cells.push([x, y, v]);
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
      type: 'heatmap', data: cells,
      label: { show: true, formatter: (p: { value: [number, number, number] }) => `${Math.round(p.value[2])}`, color: '#06100b', fontSize: 10 },
      itemStyle: { borderColor: COLORS.surface, borderWidth: 2 },
    }],
  };
}
