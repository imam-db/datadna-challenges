// Modular ECharts build: only the chart types and components the dashboard uses.
import * as echarts from 'echarts/core';
import { BarChart, LineChart, PieChart, HeatmapChart, SankeyChart } from 'echarts/charts';
import {
  GridComponent,
  TooltipComponent,
  LegendComponent,
  VisualMapComponent,
  MarkAreaComponent,
  MarkLineComponent,
  MarkPointComponent,
  AxisPointerComponent,
} from 'echarts/components';
import { SVGRenderer } from 'echarts/renderers';
import type { EChartsCoreOption } from 'echarts/core';

echarts.use([
  BarChart, LineChart, PieChart, HeatmapChart, SankeyChart,
  GridComponent, TooltipComponent, LegendComponent, VisualMapComponent, MarkAreaComponent, MarkLineComponent, MarkPointComponent, AxisPointerComponent,
  SVGRenderer,
]);

export const COLORS = {
  accent: '#39ff8f',
  body: '#e8e8e8',
  muted: '#a3a3a3',
  line: '#1a2a22',
  surface: '#0b1511',
  warn: '#ffb74d',
  bad: '#ff6b6b',
  blue: '#4fc3f7',
  purple: '#b388ff',
  yellow: '#fff176',
  slate: '#90a4ae',
};

/** Categorical palette: accent first, then muted hues that sit on the dark surface. */
export const PALETTE = [COLORS.accent, COLORS.blue, COLORS.warn, COLORS.purple, COLORS.bad, COLORS.slate, COLORS.yellow];

echarts.registerTheme('vvizh', {
  color: PALETTE,
  backgroundColor: 'transparent',
  textStyle: { fontFamily: "'DM Sans', system-ui, sans-serif", color: COLORS.muted, fontSize: 11 },
  categoryAxis: {
    axisLine: { lineStyle: { color: COLORS.line } },
    axisTick: { show: false },
    axisLabel: { color: COLORS.muted },
    splitLine: { show: false },
  },
  valueAxis: {
    axisLine: { show: false },
    axisTick: { show: false },
    axisLabel: { color: COLORS.muted },
    splitLine: { lineStyle: { color: COLORS.line } },
  },
  legend: { textStyle: { color: COLORS.muted }, icon: 'roundRect', itemWidth: 10, itemHeight: 8 },
  tooltip: {
    backgroundColor: '#101c16',
    borderColor: COLORS.line,
    textStyle: { color: COLORS.body, fontSize: 12 },
    // Stay inside the chart, and wrap long lines: on a phone the box used to run off the screen.
    confine: true,
    extraCssText: 'max-width: min(420px, 100%); white-space: normal;',
  },
});

export { echarts };
export type { EChartsCoreOption };
