// Pure functions: dashboard data in, chart option and the same numbers as a table out.
// Every chart card can show its table instead of the chart ("Table" switch).
import type { EChartsCoreOption } from '../charts/echarts';
import { COLORS } from '../charts/echarts';
import type { Mark } from './linked';
import { ciRange, intervalSeries } from './panels';
import type { CI, DashboardData } from './types';

export type Cell = string | number | null;
export interface Table { columns: string[]; rows: Cell[][] }
export interface View {
  option: EChartsCoreOption;
  table: Table;
  /** Where each terminal is drawn (lib/linked.ts). */
  marks?: Mark[];
}

// One meaning per colour (ADR 0010): blue is what the title is about, grey what it is compared with.
const SUBJECT = COLORS.blue;
const CONTEXT = COLORS.slate;
const BAND = 'rgba(144,164,174,0.16)';
const GRID = { left: 8, right: 36, top: 36, bottom: 8, containLabel: true };

export const signed = (x: number, d = 1) => `${x > 0 ? '+' : x < 0 ? '−' : ''}${Math.abs(x).toFixed(d)}`;
export const hours = (x: number, d = 1) => `${x.toFixed(d)} h`;
const monthName = (m: string) => new Date(`${m}-01T00:00:00Z`).toLocaleString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' });
export const dayName = (s: string) => new Date(`${s}T00:00:00Z`).toLocaleString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const axisName = (name: string, gap = 26) => ({ name, nameLocation: 'middle', nameGap: gap, nameTextStyle: { fontSize: 11 } });

/** The gap between the slowest and fastest terminal in 5,000 shuffles, with the real one marked. */
export function gapHistogram(d: DashboardData): View {
  const { gaps, gap } = d.terminals;
  const shown = gaps.filter((g) => g.from >= 45 && g.from < 115);
  const real = (from: number) => gap.hours >= from && gap.hours < from + 5;
  return {
    option: {
      grid: { ...GRID, top: 40, bottom: 30, right: 16 },
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, formatter: (p: { dataIndex: number }[]) => { const g = shown[p[0].dataIndex]; return `${g.from} to ${g.from + 5} hours apart<br/><b>${g.pct.toFixed(1)}%</b> of shuffles${real(g.from) ? `<br/>The real gap, ${gap.hours} hours, is here` : ''}`; } },
      xAxis: { type: 'category', data: shown.map((g) => String(g.from)), ...axisName('Hours between the slowest and the fastest terminal') },
      yAxis: { type: 'value', axisLabel: { formatter: '{value}%' } },
      series: [{
        type: 'bar', barCategoryGap: '8%',
        data: shown.map((g) => ({ value: g.pct, itemStyle: { color: real(g.from) ? SUBJECT : CONTEXT }, ...(real(g.from) ? { label: { show: true, position: 'top', color: SUBJECT, fontSize: 12, distance: 32, formatter: `Real data: ${gap.hours} h` } } : {}) })),
      }],
    },
    table: { columns: ['Hours apart', 'Shuffles (%)', 'Real data'], rows: gaps.map((g) => [`${g.from} to ${g.from + 5}`, g.pct, real(g.from) ? `${gap.hours} hours` : '']) },
  };
}

interface P { dataIndex: number }
/** One dot a terminal: the one pointed at grows and shows its name, the others step back. */
const dots = (names: string[]) => ({
  type: 'scatter',
  emphasis: { focus: 'self', scale: 1.6, label: { show: true, position: 'top', color: COLORS.body, fontSize: 11, textBorderColor: COLORS.surface, textBorderWidth: 3, formatter: (p: P) => names[p.dataIndex] } },
  blur: { itemStyle: { opacity: 0.25 } },
});

/** Every terminal's average against the range that chance gives its number of movements. */
export function terminalRange(d: DashboardData): View {
  const { terminals: ts, overall, outside } = d.terminals;
  const xs = Array.from({ length: 19 }, (_, i) => 250 + i * 5);
  const half = (n: number) => (1.96 * overall.sd) / Math.sqrt(n);
  const edge = (sign: number) => ({
    type: 'line', silent: true, showSymbol: false, z: 1, lineStyle: { color: CONTEXT, width: 1, type: 'dashed' }, itemStyle: { color: CONTEXT }, tooltip: { show: false },
    data: xs.map((x) => [x, overall.mean + sign * half(x)]),
  });
  const names = ts.map((t) => t.terminal);
  return {
    option: {
      grid: { ...GRID, top: 24, bottom: 30, right: 24 },
      tooltip: { trigger: 'item', formatter: (p: P) => { const t = ts[p.dataIndex]; return `<b>${t.terminal}</b> (${t.hub})<br/>${t.hours} hours on average, ${t.movements} movements<br/>Chance alone: ${t.low} to ${t.high}`; } },
      xAxis: { type: 'value', min: 250, max: 340, interval: 30, ...axisName('Movements, 2021 to 2024') },
      yAxis: { type: 'value', min: 440, max: 560, interval: 20, axisLabel: { formatter: '{value} h' } },
      series: [
        {
          ...dots(names), symbolSize: 9, itemStyle: { color: SUBJECT }, z: 3,
          data: ts.map((t) => ({ value: [t.movements, t.hours], ...(outside.includes(t.terminal) ? { label: { show: true, position: t.movements < 283 ? 'top' : 'right', offset: t.movements < 283 ? [-18, 0] : [0, 0], color: COLORS.body, fontSize: 11, formatter: t.terminal } } : {}) })),
          markLine: { silent: true, symbol: 'none', lineStyle: { color: CONTEXT, type: 'solid', opacity: 0.5 }, label: { show: false }, data: [{ yAxis: overall.mean }] },
        },
        { ...edge(1), endLabel: { show: false } },
        edge(-1),
      ],
    },
    table: { columns: ['Terminal', 'Hub', 'Movements', 'Average hours', '95% CI', 'Range of chance'], rows: ts.map((t) => [t.terminal, t.hub, t.movements, t.hours, ciRange(t.ci, 1), `${t.low} to ${t.high}`]) },
    marks: names.map((name, dataIndex) => ({ name, dataIndex, seriesIndex: 0 })),
  };
}

/** Averages of 2021–22 against 2023–24, with the ten that were fastest first. */
export function repeatScatter(d: DashboardData): View {
  const { terminals: ts, replay, overall } = d.terminals;
  const fast = ts.filter((t) => replay.fast.includes(t.terminal)), rest = ts.filter((t) => !replay.fast.includes(t.terminal));
  const sets = [{ name: 'Ten fastest in 2021–22', list: fast, color: SUBJECT }, { name: 'Other 40', list: rest, color: CONTEXT }];
  const mid = { silent: true, symbol: 'none', lineStyle: { color: CONTEXT, type: 'dashed', opacity: 0.6 }, label: { show: false }, data: [{ yAxis: overall.mean }, { xAxis: overall.mean }] };
  return {
    option: {
      grid: { ...GRID, top: 40, bottom: 30, right: 24 }, legend: { top: 0, left: 0 },
      tooltip: { trigger: 'item', formatter: (p: P & { seriesIndex: number }) => { const t = sets[p.seriesIndex].list[p.dataIndex]; return `<b>${t.terminal}</b><br/>2021–22: ${t.first} hours<br/>2023–24: ${t.second} hours`; } },
      xAxis: { type: 'value', min: 420, max: 580, interval: 40, axisLabel: { formatter: '{value} h' }, ...axisName('Average in 2021–22') },
      yAxis: { type: 'value', min: 420, max: 580, interval: 40, axisLabel: { formatter: '{value} h' }, name: 'Average in 2023–24', nameTextStyle: { align: 'left', fontSize: 11 }, nameGap: 8 },
      series: sets.map((s, i) => ({ ...dots(s.list.map((t) => t.terminal)), name: s.name, symbolSize: 9, itemStyle: { color: s.color }, z: i === 0 ? 4 : 3, data: s.list.map((t) => [t.first, t.second]), ...(i === 0 ? { markLine: mid } : {}) })),
    },
    table: { columns: ['Terminal', '2021–22 (hours)', '2023–24 (hours)', 'Change', 'Ten fastest at first'], rows: [...ts].sort((a, b) => a.first - b.first).map((t) => [t.terminal, t.first, t.second, Math.round((t.second - t.first) * 10) / 10, replay.fast.includes(t.terminal) ? 'Yes' : '']) },
    marks: sets.flatMap((s, seriesIndex) => s.list.map((t, dataIndex) => ({ name: t.terminal, seriesIndex, dataIndex }))),
  };
}

const effectTip = (label: string, diff: number, ci: CI, n: number) => `<b>${label}</b><br/>${signed(diff)} hours (${ciRange(ci, 1)})<br/>${n.toLocaleString('en-GB')} movements`;

/** Short names for the axis, so that a phone shows them whole. */
const SHORT: Record<string, string> = {
  'Vessel category': 'Ship', 'Vessel age': 'Age', 'Regional hub': 'Hub', 'Containers moved': 'Cargo', 'Day of the week': 'Day',
  'Under 20 years': 'under 20', '80 and older': '80 and up', 'Fewest containers': 'least', 'Second quarter': '2nd quarter', 'Third quarter': '3rd quarter', 'Most containers': 'most',
};

/** Each group of movements against all others, next to the brief's 15% target. */
export function effects(d: DashboardData): View {
  const { groups } = d.causes;
  const label = (g: { factor: string; group: string }) => `${SHORT[g.factor] ?? g.factor}: ${SHORT[g.group] ?? g.group}`;
  const labels = groups.map(label);
  const target = -d.terminals.overall.target;
  return {
    option: {
      grid: { ...GRID, top: 28, bottom: 30, right: 20 },
      tooltip: { trigger: 'item', formatter: (p: P) => { const g = groups[p.dataIndex]; return effectTip(labels[p.dataIndex], g.diff, g.diff_ci, g.movements); } },
      xAxis: { type: 'value', min: -90, max: 60, interval: 30, axisLabel: { formatter: (v: number) => signed(v, 0) }, ...axisName('Hours against all other movements') },
      yAxis: { type: 'category', inverse: true, data: labels, axisLabel: { interval: 0 } },
      series: [
        {
          ...intervalSeries(groups.map((g) => g.diff_ci), { name: 'Difference', values: groups.map((g) => g.diff), horizontal: true, color: SUBJECT }),
          markLine: {
            silent: true, symbol: 'none',
            data: [
              { xAxis: 0, lineStyle: { color: CONTEXT, type: 'solid', opacity: 0.6 }, label: { show: false } },
              { xAxis: target, lineStyle: { color: COLORS.body, type: 'dashed' }, label: { show: true, position: 'start', formatter: 'Target: 15% less', color: COLORS.body, fontSize: 11 } },
            ],
          },
        },
      ],
    },
    table: { columns: ['Factor', 'Group', 'Movements', 'Average hours', 'Against the rest', '95% CI'], rows: groups.map((g) => [g.factor, g.group, g.movements, g.hours, signed(g.diff), ciRange(g.diff_ci, 1)]) },
  };
}

/** Groups outside their 95% range of chance, found against what luck puts there. */
export function outsideChance(d: DashboardData): View {
  const rows = d.outside;
  const label = (r: { set: string; count: number }) => `${r.set} (${r.count})`;
  const bar = (name: string, color: string, data: number[]) => ({ name, type: 'bar', barMaxWidth: 14, itemStyle: { color }, data, label: { show: true, position: 'right', color: COLORS.body, fontSize: 11 } });
  return {
    option: {
      grid: { ...GRID, top: 32, bottom: 8 }, legend: { top: 0, left: 0 }, tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      xAxis: { type: 'value' }, yAxis: { type: 'category', inverse: true, data: rows.map(label), axisLabel: { interval: 0, width: 210, overflow: 'break' } },
      series: [bar('Found', SUBJECT, rows.map((r) => r.outside)), bar('Expected by chance', CONTEXT, rows.map((r) => Math.round(r.expected * 10) / 10))],
    },
    table: { columns: ['What was compared', 'Groups', 'Outside, found', 'Outside, expected'], rows: rows.map((r) => [r.set, r.count, r.outside, r.expected]) },
  };
}

/** How long movements take, in steps of 50 hours. */
export function durationShape(d: DashboardData): View {
  const { bins } = d.causes.shape;
  return {
    option: {
      grid: { ...GRID, top: 16, bottom: 30, right: 16 },
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, formatter: (p: P[]) => { const b = bins[p[0].dataIndex]; return `${b.from} to ${b.from + 50} hours<br/><b>${b.movements}</b> movements`; } },
      xAxis: { type: 'category', data: bins.map((b) => String(b.from)), ...axisName('Duration in hours, steps of 50') },
      yAxis: { type: 'value' },
      series: [{ name: 'Movements', type: 'bar', barCategoryGap: '8%', itemStyle: { color: SUBJECT }, data: bins.map((b) => b.movements) }],
    },
    table: { columns: ['Duration (hours)', 'Movements'], rows: bins.map((b) => [`${b.from} to ${b.from + 50}`, b.movements]) },
  };
}

/** Movements a week in 2021, with the week of the blockage. */
export function weeks2021(d: DashboardData): View {
  const { weeks, week_band: band, windows } = d.suez;
  const at = weeks.findIndex((w) => w.week === windows.blockage.from);
  return {
    option: {
      grid: { ...GRID, top: 24, right: 16 },
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, formatter: (p: P[]) => { const w = weeks[p[0].dataIndex]; return `Week of ${dayName(w.week)} 2021<br/><b>${w.movements}</b> movements${p[0].dataIndex === at ? '<br/>Suez Canal blocked' : ''}`; } },
      xAxis: { type: 'category', data: weeks.map((w) => dayName(w.week)), axisLabel: { interval: 6 } },
      yAxis: { type: 'value', max: 100 },
      series: [{
        name: 'Movements', type: 'bar', barCategoryGap: '20%',
        data: weeks.map((w, i) => ({ value: w.movements, itemStyle: { color: i === at ? SUBJECT : CONTEXT }, ...(i === at ? { label: { show: true, position: 'top', distance: 52, color: SUBJECT, fontSize: 12, formatter: `Canal blocked: ${w.movements}` } } : {}) })),
        markArea: { silent: true, itemStyle: { color: BAND }, label: { show: false }, data: [[{ yAxis: band.low }, { yAxis: band.high }]] },
      }],
    },
    table: { columns: ['Week from (2021)', 'Movements', 'Average hours', 'Canal blocked'], rows: weeks.map((w, i) => [dayName(w.week), w.movements, w.hours, i === at ? 'Yes' : '']) },
  };
}

/** Movements a year. */
export function yearVolume(d: DashboardData): View {
  const { years } = d.suez;
  return {
    option: {
      grid: { ...GRID, top: 24, right: 16 }, tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      xAxis: { type: 'category', data: years.map((y) => String(y.year)) }, yAxis: { type: 'value' },
      series: [{ name: 'Movements', type: 'bar', barMaxWidth: 64, itemStyle: { color: SUBJECT }, data: years.map((y) => y.movements), label: { show: true, position: 'top', color: COLORS.body, formatter: (p: { value: number }) => p.value.toLocaleString('en-GB') } }],
    },
    table: { columns: ['Year', 'Movements', 'A day', 'Containers a movement', 'Average hours', '95% CI'], rows: years.map((y) => [String(y.year), y.movements, y.per_day, y.per_movement, y.hours, ciRange(y.hours_ci, 1)]) },
  };
}

/** Each hub in the five weeks from the blockage against the rest of 2021. */
export function hubEffects(d: DashboardData): View {
  const { hubs } = d.suez;
  return {
    option: {
      grid: { ...GRID, top: 12, bottom: 30, right: 20 },
      tooltip: { trigger: 'item', formatter: (p: P) => { const h = hubs[p.dataIndex]; return effectTip(h.hub, h.diff, h.diff_ci, h.movements); } },
      xAxis: { type: 'value', min: -150, max: 150, interval: 50, axisLabel: { formatter: (v: number) => signed(v, 0) }, ...axisName('Hours against the rest of 2021') },
      yAxis: { type: 'category', inverse: true, data: hubs.map((h) => `Hub: ${h.hub}`) },
      series: [{
        ...intervalSeries(hubs.map((h) => h.diff_ci), { name: 'Difference', values: hubs.map((h) => h.diff), horizontal: true, color: SUBJECT }),
        markLine: { silent: true, symbol: 'none', data: [{ xAxis: 0, lineStyle: { color: CONTEXT, type: 'solid', opacity: 0.6 }, label: { show: false } }] },
      }],
    },
    table: { columns: ['Hub', 'Movements', 'Expected', 'Hours against the rest of 2021', '95% CI'], rows: hubs.map((h) => [h.hub, h.movements, h.expected, signed(h.diff), ciRange(h.diff_ci, 1)]) },
  };
}

/** Average duration by month, on the range that chance gives it. */
export function monthHours(d: DashboardData): View {
  const { months, outside_hours: out } = d.suez;
  const edge = { type: 'line', silent: true, showSymbol: false, stack: 'band', lineStyle: { opacity: 0 }, itemStyle: { color: CONTEXT }, z: 1 };
  return {
    option: {
      grid: { ...GRID, top: 28, right: 24 },
      tooltip: { trigger: 'axis', formatter: (p: P[]) => { const m = months[p[0].dataIndex]; return `${monthName(m.month)}<br/><b>${m.hours}</b> hours, ${m.movements} movements<br/>Chance alone: ${m.hours_low} to ${m.hours_high}`; } },
      xAxis: { type: 'category', data: months.map((m) => m.month), axisLabel: { interval: 0, formatter: (v: string) => (v.endsWith('-01') ? v.slice(0, 4) : '') } },
      yAxis: { type: 'value', min: 440, max: 560, interval: 20, axisLabel: { formatter: '{value} h' } },
      series: [
        { ...edge, data: months.map((m) => m.hours_low) },
        { ...edge, areaStyle: { color: CONTEXT, opacity: 0.16, origin: 'start' }, data: months.map((m) => Math.round((m.hours_high - m.hours_low) * 10) / 10) },
        {
          name: 'Average duration', type: 'line', showSymbol: true, symbolSize: 5, z: 3, lineStyle: { width: 2, color: SUBJECT }, itemStyle: { color: SUBJECT },
          data: months.map((m) => (out.includes(m.month) ? { value: m.hours, symbolSize: 9, label: { show: true, position: m.hours > 500 ? 'top' : 'bottom', color: COLORS.body, fontSize: 11, formatter: monthName(m.month) } } : m.hours)),
        },
      ],
    },
    table: { columns: ['Month', 'Average hours', 'Range of chance', 'Movements', 'Expected movements'], rows: months.map((m) => [monthName(m.month), m.hours, `${m.hours_low} to ${m.hours_high}`, m.movements, m.expected]) },
  };
}
