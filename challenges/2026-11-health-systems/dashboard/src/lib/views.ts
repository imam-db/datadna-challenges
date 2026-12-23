// Pure functions: dashboard data in, chart option and the same numbers as a table out.
// Every chart card can show its table instead of the chart ("Table" switch).
import type { EChartsCoreOption } from '../charts/echarts';
import { COLORS } from '../charts/echarts';
import type { Mark } from './linked';
import { callout, ciRange, intervalSeries, twoPanels, withCi } from './panels';
import type { ByPhase, CountryProfile, DashboardData, Phase, Profile, Trend } from './types';

export type Cell = string | number | null;
export interface Table {
  columns: string[];
  rows: Cell[][];
}
export interface View {
  option: EChartsCoreOption;
  table: Table;
  /** Where each country is drawn (lib/linked.ts). */
  marks?: Mark[];
}

// One meaning per colour (ADR 0010): blue is what the title is about, grey what it is compared with. No chart here judges.
const SUBJECT = COLORS.blue;
const CONTEXT = COLORS.slate;
/** A second grey, for a second comparison: 5:1 on the card, so its labels stay readable. */
const OTHER = '#7c8794';
const UK = 'United Kingdom';
/** Categories without an order, the exception of ADR 0010: four colours, then the same again dashed. */
const CATEGORIES = [COLORS.blue, COLORS.purple, COLORS.body, COLORS.slate];
const category = (i: number) => ({ itemStyle: { color: CATEGORIES[i % 4] }, lineStyle: { width: 2, color: CATEGORIES[i % 4], type: i < 4 ? 'solid' : 'dashed' } });
/** One bar a country: the one pointed at stands out, the others step back. */
const countryBars = { type: 'bar', emphasis: { focus: 'self' }, blur: { itemStyle: { opacity: 0.3 } } };
const marksOf = (names: string[], seriesIndex = 0): Mark[] => names.map((name, dataIndex) => ({ name, dataIndex, seriesIndex }));

export const PHASES: Phase[] = ['Pre-Pandemic', 'Acute Pandemic', 'Recovery', 'Post-Pandemic'];
const GRID = { left: 8, right: 36, top: 36, bottom: 8, containLabel: true };
export const pct = (v: number | null | undefined, digits = 1) => (v === null || v === undefined ? '–' : `${v.toFixed(digits)}%`);
const pctAxis = (extra: Record<string, unknown> = {}) => ({ type: 'value', axisLabel: { formatter: '{value}%' }, ...extra });
const tip = (unit = '%', digits = 1) => ({
  trigger: 'axis', axisPointer: { type: 'shadow' },
  valueFormatter: (v: unknown) => (typeof v === 'number' ? `${v.toFixed(digits)}${unit}` : String(v)),
});
const round = (x: number, d = 2) => Math.round(x * 10 ** d) / 10 ** d;
/** Short WHO region names for axes and legends; the tables keep the full names. */
export const shortRegion = (r: string) => r.replace(/ Region$/, '').replace(/^Region of the /, '').replace(/^Eastern /, 'E. ');

/** Shaded bands for the pandemic phases on a quarterly category axis. */
function phaseBands(quarters: { quarter: string; phase: Phase }[]) {
  const bands: [{ name: string; xAxis: string; itemStyle: { color: string } }, { xAxis: string }][] = [];
  for (const ph of ['Acute Pandemic', 'Recovery'] as Phase[]) {
    const qs = quarters.filter((q) => q.phase === ph);
    if (qs.length) bands.push([{ name: ph, xAxis: qs[0].quarter, itemStyle: { color: ph === 'Acute Pandemic' ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.03)' } }, { xAxis: qs[qs.length - 1].quarter }]);
  }
  return { silent: true, label: { color: COLORS.muted, fontSize: 10, position: 'insideTop' }, data: bands };
}

/** The row with the largest (or, with sign -1, smallest) value. */
const extreme = <T,>(rows: T[], value: (x: T) => number, sign: 1 | -1 = 1): T => rows.reduce((a, b) => (sign * value(b) > sign * value(a) ? b : a));

const quarterLabel = (v: string) => (v.endsWith('Q1') ? v.slice(0, 4) : '');

/** ICU occupancy and ED 4-hour performance by quarter, with the Acute and Recovery phases shaded. */
export function shockTrend(d: DashboardData): View {
  const q = d.shock.quarters;
  const icuPeak = extreme(q, (x) => x.icu);
  const edLow = extreme(q, (x) => x.ed, -1);
  return {
    option: {
      grid: { ...GRID, top: 44 }, legend: { top: 0, left: 0 }, tooltip: tip(),
      xAxis: { type: 'category', data: q.map((x) => x.quarter), axisLabel: { formatter: quarterLabel, interval: 0 } },
      yAxis: pctAxis({ min: 50, max: 100 }),
      series: [
        { name: 'ICU occupancy', type: 'line', showSymbol: false, lineStyle: { width: 3, color: CONTEXT }, itemStyle: { color: CONTEXT }, data: q.map((x) => x.icu), markArea: phaseBands(q), markPoint: callout([{ x: icuPeak.quarter, y: icuPeak.icu, text: `Peak ${icuPeak.icu.toFixed(1)}%, ${icuPeak.quarter}` }], { color: CONTEXT }) },
        { name: 'ED seen within 4 hours', type: 'line', showSymbol: false, lineStyle: { width: 3, color: COLORS.blue }, itemStyle: { color: COLORS.blue }, data: q.map((x) => x.ed), markPoint: callout([{ x: edLow.quarter, y: edLow.ed, text: `Low ${edLow.ed.toFixed(1)}%, ${edLow.quarter}`, position: 'bottom' }], { color: COLORS.blue }) },
      ],
    },
    table: { columns: ['Quarter', 'Phase', 'ICU occupancy %', 'ED within 4 hours %', 'Respiratory illness %'], rows: q.map((x) => [x.quarter, x.phase, x.icu, x.ed, x.respiratory]) },
  };
}

/** ICU occupancy, ED 4-hour performance and respiratory illness by phase. */
export function byPhase(d: DashboardData): View {
  const p = d.shock.by_phase;
  // Numbers without the % sign: the axis carries it, and on a phone four labels share a group's width.
  const label = (color: string) => ({ show: true, position: 'top', color, fontSize: 10, formatter: (x: { value: number }) => x.value.toFixed(1) });
  return {
    option: {
      grid: GRID, legend: { top: 0, left: 0 }, tooltip: tip(),
      xAxis: { type: 'category', data: PHASES },
      yAxis: pctAxis({ min: 0, max: 100 }),
      series: [
        { name: 'ICU occupancy', type: 'bar', itemStyle: { color: CONTEXT }, data: p.map((x) => x.icu_occupancy_pct), label: label(COLORS.muted) },
        { name: 'ED within 4 hours', type: 'bar', itemStyle: { color: COLORS.blue }, data: p.map((x) => x.ed_4hr_pct), label: label(COLORS.muted) },
      ],
    },
    table: {
      columns: ['Phase', 'ICU occupancy %', 'ED within 4 hours %', 'Respiratory illness %', 'Excess deaths per 100,000', 'Beds per 1,000'],
      rows: p.map((x) => [x.phase, x.icu_occupancy_pct, x.ed_4hr_pct, x.respiratory_illness_pct, x.excess_mortality_per_100k, x.beds_per_1000]),
    },
  };
}

/** Respiratory illness by quarter. */
export function respiratoryTrend(d: DashboardData): View {
  const q = d.shock.quarters;
  return {
    option: {
      grid: GRID, tooltip: tip('%', 2),
      xAxis: { type: 'category', data: q.map((x) => x.quarter), axisLabel: { formatter: quarterLabel, interval: 0 } },
      yAxis: pctAxis({ min: 6, max: 12 }),
      series: [{ name: 'Respiratory illness', type: 'line', showSymbol: false, lineStyle: { width: 3, color: SUBJECT }, itemStyle: { color: SUBJECT }, data: q.map((x) => x.respiratory), markArea: phaseBands(q) }],
    },
    table: { columns: ['Quarter', 'Phase', 'Respiratory illness %'], rows: q.map((x) => [x.quarter, x.phase, x.respiratory]) },
  };
}

/** Excess deaths by quarter, with the phases shaded and the expected level as a line. */
export function excessTrend(d: DashboardData): View {
  const q = d.shock.quarters;
  const peak = extreme(q, (x) => x.excess);
  const last = q[q.length - 1];
  return {
    option: {
      grid: GRID, tooltip: tip(' per 100,000', 1),
      xAxis: { type: 'category', data: q.map((x) => x.quarter), axisLabel: { formatter: quarterLabel, interval: 0 } },
      yAxis: { type: 'value', name: 'per 100,000', nameTextStyle: { align: 'left' }, boundaryGap: [0, '20%'] }, // room for the peak label under the phase names
      series: [{
        name: 'Excess deaths', type: 'bar', barWidth: '70%', data: q.map((x) => ({ value: x.excess, itemStyle: { color: x.phase === 'Post-Pandemic' ? SUBJECT : CONTEXT } })),
        markArea: phaseBands(q),
        markPoint: callout([
          { x: peak.quarter, y: peak.excess, text: `Peak ${peak.excess.toFixed(1)}, ${peak.quarter}` },
          { x: last.quarter, y: last.excess, text: last.excess.toFixed(1) },
        ], { dot: false }),
      }],
    },
    table: { columns: ['Quarter', 'Phase', 'Excess deaths per 100,000'], rows: q.map((x) => [x.quarter, x.phase, x.excess]) },
  };
}

/** Each country's excess deaths after the pandemic, Post-Pandemic phase average. */
export function excessByCountry(d: DashboardData): View {
  const c = [...d.shock.excess_by_country].sort((a, b) => a.post - b.post);
  return {
    option: {
      grid: { ...GRID, top: 8, bottom: 28 },
      tooltip: {
        trigger: 'axis', axisPointer: { type: 'shadow' },
        formatter: (ps: { dataIndex: number }[]) => {
          const x = c[ps[0].dataIndex];
          return `<b>${x.country}</b><br/>Acute ${x.acute.toFixed(1)}, Recovery ${x.recovery.toFixed(1)}, Post ${x.post.toFixed(1)} per 100,000`;
        },
      },
      xAxis: { type: 'value', name: 'per 100,000', nameLocation: 'middle', nameGap: 24 },
      yAxis: { type: 'category', data: c.map((x) => x.country), triggerEvent: true, axisLabel: { fontSize: 10, interval: 0 } },
      series: [{ ...countryBars, barWidth: '70%', data: c.map((x) => ({ value: x.post, itemStyle: { color: x.post > 0 ? SUBJECT : CONTEXT } })) }],
    },
    marks: marksOf(c.map((x) => x.country)),
    table: {
      columns: ['Country', 'WHO region', 'Pre-Pandemic', 'Acute Pandemic', 'Recovery', 'Post-Pandemic'],
      rows: [...c].reverse().map((x) => [x.country, x.who_region, x.pre, x.acute, x.recovery, x.post]),
    },
  };
}

/** Metrics that did not move with the pandemic: readmissions and length of stay. */
export function flatMetrics(d: DashboardData): View {
  const p = d.shock.by_phase;
  return {
    option: {
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      ...twoPanels(PHASES,
        { name: 'Readmitted within 30 days (%)', yAxis: { min: 0, max: 16, axisLabel: { formatter: '{value}%' } }, series: [{ name: 'Readmitted within 30 days (%)', type: 'bar', barWidth: '45%', itemStyle: { color: SUBJECT }, data: p.map((x) => x.readmission_30d_pct), label: { show: true, position: 'top', color: COLORS.muted, fontSize: 10, formatter: (x: { value: number }) => x.value.toFixed(2) } }] },
        { name: 'Average length of stay (days)', yAxis: { min: 0, max: 8 }, series: [{ name: 'Average length of stay (days)', type: 'bar', barWidth: '45%', itemStyle: { color: COLORS.blue }, data: p.map((x) => x.avg_length_of_stay_days), label: { show: true, position: 'top', color: COLORS.muted, fontSize: 10, formatter: (x: { value: number }) => x.value.toFixed(2) } }] }),
    },
    table: { columns: ['Phase', 'Readmitted within 30 days %', 'Average length of stay (days)'], rows: p.map((x) => [x.phase, x.readmission_30d_pct, x.avg_length_of_stay_days]) },
  };
}

/** Each country's ICU rise from Pre-Pandemic to Acute Pandemic; countries that peaked in Recovery stand out. */
export function icuByCountry(d: DashboardData): View {
  const c = [...d.shock.icu_by_country].sort((a, b) => a.change - b.change);
  return {
    option: {
      grid: { ...GRID, top: 8, bottom: 28 },
      tooltip: {
        trigger: 'axis', axisPointer: { type: 'shadow' },
        formatter: (ps: { dataIndex: number }[]) => {
          const x = c[ps[0].dataIndex];
          return `<b>${x.country}</b><br/>Pre ${x.pre.toFixed(1)}% → Acute ${x.acute.toFixed(1)}% (+${x.change.toFixed(1)})<br/>Recovery ${x.recovery.toFixed(1)}%, Post ${x.post.toFixed(1)}%<br/>Peak: ${x.peak_phase}`;
        },
      },
      xAxis: { type: 'value', name: 'points', nameLocation: 'middle', nameGap: 24 },
      yAxis: { type: 'category', data: c.map((x) => x.country), triggerEvent: true, axisLabel: { fontSize: 10, interval: 0 } },
      series: [{
        ...countryBars, barWidth: '70%',
        data: c.map((x) => ({ value: x.change, itemStyle: { color: x.peak_phase === 'Recovery' ? SUBJECT : CONTEXT } })),
      }],
    },
    marks: marksOf(c.map((x) => x.country)),
    table: {
      columns: ['Country', 'WHO region', 'Pre-Pandemic %', 'Acute Pandemic %', 'Recovery %', 'Post-Pandemic %', 'Change, Pre → Acute', 'Highest phase'],
      rows: [...c].reverse().map((x) => [x.country, x.who_region, x.pre, x.acute, x.recovery, x.post, x.change, x.peak_phase]),
    },
  };
}

/** A metric by WHO region and phase, one line per region. */
function regionPhases(rows: ByPhase[], name: string, axis: Record<string, unknown>): View {
  return {
    option: {
      grid: { ...GRID, top: 52 }, legend: { top: 0, left: 0 }, tooltip: tip(),
      xAxis: { type: 'category', data: PHASES },
      yAxis: pctAxis(axis),
      series: rows.map((r, i) => ({ name: shortRegion(r.who_region), type: 'line', symbolSize: 6, ...category(i), data: PHASES.map((p) => r[p]) })),
    },
    table: { columns: ['WHO region', ...PHASES.map((p) => `${p} ${name}`)], rows: rows.map((r) => [r.who_region, ...PHASES.map((p) => r[p])]) },
  };
}

export const edByRegion = (d: DashboardData) => regionPhases(d.shock.ed_by_region, '%', { min: 50, max: 90 });

/** Average elective wait by year, all regions. */
export function waitsByYear(d: DashboardData): View {
  const y = d.electives.by_year;
  return {
    option: {
      grid: GRID, tooltip: tip(' weeks'),
      xAxis: { type: 'category', data: y.map((x) => String(x.year)) },
      yAxis: { type: 'value', name: 'weeks', min: 0 },
      series: [{ type: 'bar', data: y.map((x) => ({ value: x.wait, itemStyle: { color: x.year === 2021 ? SUBJECT : CONTEXT } })), label: { show: true, position: 'top', color: COLORS.muted, formatter: (x: { value: number }) => x.value.toFixed(1) } }],
    },
    table: { columns: ['Year', 'Median elective wait (weeks)'], rows: y.map((x) => [String(x.year), x.wait]) },
  };
}

/** Each country's 2021 wait ÷ its 2019 wait, with the overall ratio. */
export function electiveRatios(d: DashboardData): View {
  const e = d.electives;
  const c = [...e.by_country].sort((a, b) => a.ratio - b.ratio);
  return {
    option: {
      grid: { ...GRID, top: 24 },
      tooltip: {
        trigger: 'axis', axisPointer: { type: 'shadow' },
        formatter: (ps: { dataIndex: number }[]) => {
          const x = c[ps[0].dataIndex];
          return `<b>${x.country}</b><br/>${x.w2019.toFixed(1)} → ${x.w2021.toFixed(1)} weeks: ${x.ratio.toFixed(2)}×`;
        },
      },
      xAxis: { type: 'value', axisLabel: { formatter: '{value}×' } },
      yAxis: { type: 'category', data: c.map((x) => x.country), triggerEvent: true, axisLabel: { fontSize: 10, interval: 0 } },
      series: [{
        ...countryBars, barWidth: '70%',
        data: c.map((x) => ({ value: x.ratio, itemStyle: { color: x.ratio >= 1.5 ? SUBJECT : CONTEXT } })),
        markLine: { silent: true, symbol: 'none', lineStyle: { color: COLORS.body, type: 'dashed' }, label: { formatter: `All ${e.ratio_2021_2019.toFixed(2)}×`, color: COLORS.body, fontSize: 10, position: 'end' }, data: [{ xAxis: e.ratio_2021_2019 }] },
      }],
    },
    marks: marksOf(c.map((x) => x.country)),
    table: {
      columns: ['Country', 'WHO region', '2019 (weeks)', '2021 (weeks)', '2021 ÷ 2019', `Within ${e.similar_band} of ${e.ratio_2021_2019}`],
      rows: [...c].reverse().map((x) => [x.country, x.who_region, x.w2019, x.w2021, x.ratio, x.similar ? 'Yes' : 'No']),
    },
  };
}

/** Waits in the Nordic countries and Germany against their own 2019 average, by quarter from 2021. */
export function nordicRecovery(d: DashboardData): View {
  const rows = d.electives.nordic_de_quarters;
  const quarters = [...new Set(rows.map((x) => x.quarter))];
  const countries = [...new Set(rows.map((x) => x.country))];
  const v = (c: string, q: string) => rows.find((x) => x.country === c && x.quarter === q)?.vs_2019 ?? null;
  return {
    option: {
      grid: { ...GRID, top: 44 }, legend: { top: 0, left: 0 }, tooltip: tip('×', 2),
      xAxis: { type: 'category', data: quarters, axisLabel: { formatter: quarterLabel, interval: 0 } },
      yAxis: { type: 'value', min: 0.5, axisLabel: { formatter: '{value}×' } },
      series: countries.map((c, i) => ({
        name: c, type: 'line', showSymbol: false, ...category(i), data: quarters.map((q) => v(c, q)),
        ...(i === 0 ? { markLine: { silent: true, symbol: 'none', lineStyle: { color: COLORS.muted, type: 'dashed' }, label: { formatter: '2019 level', color: COLORS.muted, fontSize: 10, position: 'insideStartTop' }, data: [{ yAxis: 1 }] } } : {}),
      })),
    },
    table: { columns: ['Quarter', ...countries.map((c) => `${c} ÷ 2019`)], rows: quarters.map((q) => [q, ...countries.map((c) => v(c, q))]) },
  };
}

/** Elective rise and recovery by health system model: medians, with the range of the 2021 rise. */
export function electivesByModel(d: DashboardData): View {
  const m = d.electives.by_model;
  const name = (x: (typeof m)[number]) => `${x.model} (${x.countries})`;
  return {
    option: {
      // Horizontal: model names are long.
      grid: { ...GRID, top: 36 }, legend: { top: 0, left: 0 }, tooltip: tip('×', 2),
      yAxis: { type: 'category', data: m.map(name), inverse: true, axisLabel: { interval: 0 } },
      xAxis: { type: 'value', min: 0, axisLabel: { formatter: '{value}×' } },
      series: [
        { name: '2021 ÷ 2019, median', type: 'bar', itemStyle: { color: CONTEXT }, data: m.map((x) => x.rise) },
        { name: '2024 ÷ 2019, median', type: 'bar', itemStyle: { color: COLORS.blue }, data: m.map((x) => x.now) },
      ],
    },
    table: {
      columns: ['Health system model', 'Countries', '2021 ÷ 2019, median', 'Lowest', 'Highest', '2024 ÷ 2019, median'],
      rows: m.map((x) => [x.model, x.countries, x.rise, x.rise_min, x.rise_max, x.now]),
    },
  };
}

/** The 12 Beveridge (tax-funded) systems: 2024 wait against their own 2019 wait. */
export function beveridgeRecovery(d: DashboardData): View {
  const b = [...d.electives.beveridge_2024].sort((a, c) => a.vs_2019 - c.vs_2019);
  return {
    option: {
      grid: { ...GRID, top: 24 }, tooltip: tip('×', 2),
      xAxis: { type: 'value', min: 0, axisLabel: { formatter: '{value}×' } },
      yAxis: { type: 'category', data: b.map((x) => x.country), triggerEvent: true, axisLabel: { interval: 0 } },
      series: [{
        ...countryBars, barWidth: '65%', data: b.map((x) => ({ value: x.vs_2019, itemStyle: { color: x.country === UK ? SUBJECT : CONTEXT } })),
        markLine: { silent: true, symbol: 'none', lineStyle: { color: COLORS.muted, type: 'dashed' }, label: { formatter: '2019 level', color: COLORS.muted, fontSize: 10, position: 'end' }, data: [{ xAxis: 1 }] },
      }],
    },
    marks: marksOf(b.map((x) => x.country)),
    table: { columns: ['Country', '2024 wait ÷ 2019 wait'], rows: [...b].reverse().map((x) => [x.country, x.vs_2019]) },
  };
}

/** United Kingdom against the EU members: average elective wait by year. */
export function ukEuWaits(d: DashboardData): View {
  const y = d.electives.uk_eu_by_year;
  const passed = y.find((x) => x.uk > x.eu);
  return {
    option: {
      grid: { ...GRID, top: 64 }, legend: { top: 0, left: 0 }, tooltip: tip(' weeks'),
      xAxis: { type: 'category', data: y.map((x) => String(x.year)) },
      yAxis: { type: 'value', name: 'weeks', min: 0 },
      series: [
        { name: 'United Kingdom', type: 'line', symbolSize: 7, lineStyle: { width: 3, color: SUBJECT }, itemStyle: { color: SUBJECT }, data: y.map((x) => x.uk), ...(passed ? { markPoint: callout([{ x: String(passed.year), y: passed.uk, text: `UK passes the EU, ${passed.year}`, position: 'bottom', distance: 18 }], { color: SUBJECT }) } : {}) },
        { name: 'EU members', type: 'line', symbolSize: 7, lineStyle: { width: 3, color: CONTEXT }, itemStyle: { color: CONTEXT }, data: y.map((x) => x.eu) },
      ],
    },
    table: {
      columns: ['Year', 'United Kingdom (weeks)', 'EU (weeks)', 'United Kingdom ÷ its 2019', 'EU ÷ its 2019', 'United Kingdom ÷ EU'],
      rows: y.map((x) => [String(x.year), x.uk, x.eu, x.uk_vs_2019, x.eu_vs_2019, x.uk_to_eu]),
    },
  };
}

const usd = (v: number) => `$${Math.round(v).toLocaleString('en-GB')}`;

/** Health spending per person, United Kingdom against the EU members, by year. */
export function spendByYear(d: DashboardData): View {
  const y = d.spending.by_year;
  return {
    option: {
      grid: GRID, legend: { top: 0, left: 0 },
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: (v: unknown) => (typeof v === 'number' ? usd(v) : String(v)) },
      xAxis: { type: 'category', data: y.map((x) => String(x.year)) },
      yAxis: { type: 'value', axisLabel: { formatter: (v: number) => `$${v / 1000}k` } },
      series: [
        { name: 'United Kingdom', type: 'bar', itemStyle: { color: SUBJECT }, data: y.map((x) => x.uk) },
        { name: 'EU members', type: 'bar', itemStyle: { color: CONTEXT }, data: y.map((x) => x.eu) },
      ],
    },
    table: { columns: ['Year', 'United Kingdom (USD)', 'EU (USD)', 'United Kingdom ÷ EU'], rows: y.map((x) => [String(x.year), x.uk, x.eu, x.uk_to_eu]) },
  };
}

/** Each EU member's spending per person, with the United Kingdom's average as a line. */
export function spendEuCountries(d: DashboardData): View {
  const s = d.spending;
  const c = [...s.eu_countries].sort((a, b) => a.spend - b.spend);
  return {
    option: {
      grid: { ...GRID, top: 24, right: 48 },
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: (v: unknown) => (typeof v === 'number' ? usd(v) : String(v)) },
      xAxis: { type: 'value', axisLabel: { formatter: (v: number) => `$${v / 1000}k` } },
      yAxis: { type: 'category', data: c.map((x) => x.country), triggerEvent: true, axisLabel: { interval: 0 } },
      series: [{
        ...countryBars, barWidth: '65%', data: c.map((x) => ({ value: x.spend, itemStyle: { color: x.spend < s.uk ? SUBJECT : CONTEXT } })),
        markLine: { silent: true, symbol: 'none', lineStyle: { color: COLORS.body, type: 'dashed' }, label: { formatter: `UK ${usd(s.uk)}`, color: COLORS.body, fontSize: 10, position: 'end' }, data: [{ xAxis: s.uk }] },
      }],
    },
    marks: marksOf(c.map((x) => x.country)),
    table: { columns: ['Country', 'Spending per person (USD), 2018–2024'], rows: [...c].reverse().map((x) => [x.country, x.spend]).concat([['United Kingdom (not EU)', s.uk], ['EU average', s.eu]]) },
  };
}

/** Burnout index and vacancy rate by survey year. */
export function burnoutVacancyByYear(d: DashboardData): View {
  const y = d.workforce.by_year;
  const burn = extreme(y, (x) => x.burnout_index);
  const vac = extreme(y, (x) => x.vacancy_rate_pct);
  return {
    option: {
      tooltip: { trigger: 'axis' },
      ...twoPanels(y.map((x) => String(x.year)),
        { name: 'Burnout index (0–100)', yAxis: { min: 50, max: 80 }, series: [{ name: 'Burnout index (0–100)', type: 'line', symbolSize: 7, lineStyle: { width: 3, color: SUBJECT }, itemStyle: { color: SUBJECT }, data: y.map((x) => x.burnout_index), markPoint: callout([{ x: String(burn.year), y: burn.burnout_index, text: `Peak ${burn.burnout_index.toFixed(1)}, ${burn.year}` }], { color: SUBJECT }) }] },
        { name: 'Vacancy rate (%)', yAxis: { min: 0, max: 14, axisLabel: { formatter: '{value}%' } }, series: [{ name: 'Vacancy rate (%)', type: 'line', symbolSize: 7, lineStyle: { width: 3, color: COLORS.blue }, itemStyle: { color: COLORS.blue }, data: y.map((x) => x.vacancy_rate_pct), markPoint: callout([{ x: String(vac.year), y: vac.vacancy_rate_pct, text: `Peak ${vac.vacancy_rate_pct.toFixed(1)}%, ${vac.year}` }], { color: COLORS.blue }) }] }),
    },
    table: {
      columns: ['Year', 'Burnout index', 'Vacancy rate %', 'Doctors per 1,000', 'Nurses per 1,000', 'Trained abroad %'],
      rows: y.map((x) => [String(x.year), x.burnout_index, x.vacancy_rate_pct, x.doctors_per_1000, x.nurses_per_1000, x.international_recruit_pct]),
    },
  };
}

/** Every region-year: burnout against vacancy rate, with the least-squares line. */
export function burnoutScatter(d: DashboardData): View {
  const w = d.workforce;
  const xs = w.points.map((p) => p.burnout);
  const [lo, hi] = [Math.min(...xs), Math.max(...xs)];
  const line = (x: number) => round(w.corr.intercept + w.corr.vacancy_per_burnout_point * x);
  const years = [...new Set(w.points.map((p) => p.year))].sort();
  return {
    option: {
      // One colour: the point is the slope, not the year (spec 2026-12-direct-labels). The year is in the tooltip and the table.
      grid: { ...GRID, top: 40, right: 72, bottom: 28 },
      tooltip: { trigger: 'item', formatter: (p: { data: [number, number, string] }) => `${p.data[2]}<br/>Burnout ${p.data[0].toFixed(1)}, vacancies ${p.data[1].toFixed(1)}%` },
      xAxis: { type: 'value', name: 'burnout index', nameLocation: 'middle', nameGap: 24, min: Math.floor(lo / 5) * 5, max: Math.ceil(hi / 5) * 5 },
      yAxis: pctAxis({ name: 'vacancy rate', nameTextStyle: { align: 'left' }, min: 0 }),
      series: [
        {
          name: 'Region-years', type: 'scatter', symbolSize: 4, itemStyle: { color: COLORS.blue, opacity: 0.45 },
          data: w.points.map((p) => [p.burnout, p.vacancy, `${p.country} (${p.code}), ${p.year}`]),
        },
        {
          name: 'Fitted line', type: 'line', showSymbol: false, silent: true, lineStyle: { color: COLORS.body, type: 'dashed', width: 2 }, itemStyle: { color: COLORS.body }, data: [[lo, line(lo)], [hi, line(hi)]],
          endLabel: { show: true, formatter: 'Fitted line', color: COLORS.body, fontSize: 11, distance: 6 },
        },
      ],
    },
    table: {
      columns: ['Year', 'Region-years', 'Average burnout', 'Average vacancy rate %'],
      rows: years.map((y) => {
        const ps = w.points.filter((p) => p.year === y);
        return [String(y), ps.length, round(ps.reduce((s, p) => s + p.burnout, 0) / ps.length, 1), round(ps.reduce((s, p) => s + p.vacancy, 0) / ps.length, 1)];
      }),
    },
  };
}

/** Where the burnout-vacancy link lives: correlation pooled, within countries and between country averages. */
export function correlationLevels(d: DashboardData): View {
  const c = d.workforce.corr;
  const rows: [string, number][] = [['All region-years', c.pooled], ['Within countries', c.within_countries], ['Between country averages', c.between_countries]];
  return {
    option: {
      grid: GRID, tooltip: tip('', 2),
      xAxis: { type: 'category', data: rows.map((r) => r[0]) },
      yAxis: { type: 'value', min: 0, max: 1, name: 'r' },
      series: [
        { type: 'bar', barWidth: '50%', data: rows.map((r, i) => ({ value: r[1], itemStyle: { color: i === 1 ? SUBJECT : CONTEXT } })), label: { show: true, position: 'insideBottom', color: COLORS.surface, formatter: (x: { value: number }) => x.value.toFixed(2) } },
        intervalSeries([c.pooled_ci, c.within_countries_ci, null], { name: '95% interval, resampling countries', color: COLORS.body }),
      ],
    },
    table: { columns: ['Cut', 'Correlation (r)', '95% interval'], rows: rows.map((r, i) => [r[0], r[1], i < 2 ? ciRange([c.pooled_ci, c.within_countries_ci][i]) : null]) },
  };
}

/** Vacancy rate by year, United Kingdom against the EU members. */
export function ukEuVacancy(d: DashboardData): View {
  const y = d.workforce.uk_eu_vacancy.by_year;
  return {
    option: {
      grid: { ...GRID, top: 44 }, legend: { top: 0, left: 0 }, tooltip: tip(),
      xAxis: { type: 'category', data: y.map((x) => String(x.year)) },
      yAxis: pctAxis({ min: 0 }),
      series: [
        { name: 'United Kingdom', type: 'line', symbolSize: 7, lineStyle: { width: 3, color: SUBJECT }, itemStyle: { color: SUBJECT }, data: y.map((x) => x.uk) },
        { name: 'EU members', type: 'line', symbolSize: 7, lineStyle: { width: 3, color: CONTEXT }, itemStyle: { color: CONTEXT }, data: y.map((x) => x.eu) },
      ],
    },
    table: { columns: ['Year', 'United Kingdom %', 'EU %', 'United Kingdom ÷ EU'], rows: y.map((x) => [String(x.year), x.uk, x.eu, x.uk_to_eu]) },
  };
}

/** Burnout by year, United Kingdom against the other high-income countries. */
export function ukBurnout(d: DashboardData): View {
  const y = d.workforce.burnout_uk_other_hi;
  const peak = extreme(y, (x) => x.uk);
  return {
    option: {
      grid: { ...GRID, top: 44 }, legend: { top: 0, left: 0 }, tooltip: tip(''),
      xAxis: { type: 'category', data: y.map((x) => String(x.year)) },
      yAxis: { type: 'value', min: 50, max: 80 },
      series: [
        { name: 'United Kingdom', type: 'line', symbolSize: 7, lineStyle: { width: 3, color: SUBJECT }, itemStyle: { color: SUBJECT }, data: y.map((x) => x.uk), markPoint: callout([{ x: String(peak.year), y: peak.uk, text: `Peak ${peak.uk.toFixed(1)}, ${peak.year}` }], { color: SUBJECT }) },
        { name: 'Other high-income countries', type: 'line', symbolSize: 7, lineStyle: { width: 3, color: COLORS.slate }, itemStyle: { color: COLORS.slate }, data: y.map((x) => x.other_high_income) },
      ],
    },
    table: { columns: ['Year', 'United Kingdom', 'Other high-income countries'], rows: y.map((x) => [String(x.year), x.uk, x.other_high_income]) },
  };
}

/** A recorded prevalence by WHO region and year, one line per region. */
function regionTrend(d: DashboardData, rows: Trend[], axis: Record<string, unknown>): View {
  return {
    option: {
      grid: { ...GRID, top: 52 }, legend: { top: 0, left: 0 }, tooltip: tip('%', 2),
      xAxis: { type: 'category', data: d.disease.years.map(String) },
      yAxis: pctAxis(axis),
      series: rows.map((r, i) => ({ name: shortRegion(r.who_region), type: 'line', symbolSize: 5, ...category(i), data: r.years })),
    },
    table: {
      columns: ['WHO region', 'Countries', '2018 %', '2024 %', 'Slope (points a year)', 'Endpoint estimate'],
      rows: rows.map((r) => [r.who_region, r.countries, r.y2018, r.y2024, r.slope, r.endpoint]),
    },
  };
}

export const cvdTrend = (d: DashboardData) => regionTrend(d, d.disease.cvd, { min: 0 });
export const diabetesTrend = (d: DashboardData) => regionTrend(d, d.disease.diabetes, { min: 0 });

/** Slopes side by side: cardiovascular disease and diabetes, points a year, by WHO region. */
export function diseaseSlopes(d: DashboardData): View {
  const regions = d.disease.cvd.map((r) => r.who_region);
  const s = (rows: Trend[], r: string) => rows.find((x) => x.who_region === r)?.slope ?? null;
  return {
    option: {
      // Horizontal: region names are long, and a phone has no room for six of them side by side.
      grid: { ...GRID, top: 36, bottom: 28 }, legend: { top: 0, left: 0 }, tooltip: tip(' pts a year', 3),
      yAxis: { type: 'category', data: regions.map(shortRegion), inverse: true, axisLabel: { interval: 0 } },
      xAxis: { type: 'value', min: 0, name: 'points a year', nameLocation: 'middle', nameGap: 24 },
      series: [
        { name: 'Cardiovascular disease', type: 'bar', itemStyle: { color: SUBJECT }, data: regions.map((r) => s(d.disease.cvd, r)) },
        { name: 'Diabetes', type: 'bar', itemStyle: { color: COLORS.purple }, data: regions.map((r) => s(d.disease.diabetes, r)) },
      ],
    },
    table: { columns: ['WHO region', 'Cardiovascular disease (points a year)', 'Diabetes (points a year)'], rows: regions.map((r) => [r, s(d.disease.cvd, r), s(d.disease.diabetes, r)]) },
  };
}

/** Recorded cancer incidence by income group, indexed to 2018 = 100 so both groups share an axis. */
export function cancerIndex(d: DashboardData): View {
  const years = d.disease.years;
  const colors: Record<string, string> = { 'High income': CONTEXT, 'Low income': SUBJECT };
  return {
    option: {
      grid: { ...GRID, top: 64 }, legend: { top: 0, left: 0 }, tooltip: tip('', 1),
      xAxis: { type: 'category', data: years.map(String) },
      yAxis: { type: 'value', min: 80, max: 110, name: '2018 = 100' },
      series: d.disease.cancer.map((c) => ({
        name: c.income_group, type: 'line', symbolSize: 7, lineStyle: { width: 3, color: colors[c.income_group] }, itemStyle: { color: colors[c.income_group] },
        data: c.years.map((v) => round((v / c.years[0]) * 100, 1)),
      })),
    },
    table: {
      columns: ['Year', ...d.disease.cancer.map((c) => `${c.income_group} (per 100,000)`)],
      rows: years.map((y, i) => [String(y), ...d.disease.cancer.map((c) => c.years[i])]),
    },
  };
}

/** Health system regions per country: the rows behind every average. */
export function regionsPerCountry(d: DashboardData): View {
  const c = [...d.countries].sort((a, b) => a.regions - b.regions || b.country.localeCompare(a.country));
  return {
    option: {
      grid: { ...GRID, top: 8 }, tooltip: tip(' regions', 0),
      xAxis: { type: 'value', minInterval: 4 },
      yAxis: { type: 'category', data: c.map((x) => x.country), triggerEvent: true, axisLabel: { fontSize: 10, interval: 0 } },
      series: [{ ...countryBars, barWidth: '70%', data: c.map((x) => ({ value: x.regions, itemStyle: { color: x.regions === c[c.length - 1].regions ? SUBJECT : CONTEXT } })) }],
    },
    marks: marksOf(c.map((x) => x.country)),
    table: { columns: ['Country', 'Income group', 'WHO region', 'EU member', 'Regions'], rows: [...c].reverse().map((x) => [x.country, x.income_group, x.who_region, x.eu ? 'Yes' : 'No', x.regions]) },
  };
}

// Countries tab: one country against all regions and the EU members. Each view takes the chosen country.
const CUTS = (c: CountryProfile, d: DashboardData): [string, Profile, string][] => [
  [c.country, c, SUBJECT], ['All regions', d.by_country.all, CONTEXT], ['EU members', d.by_country.eu, OTHER],
];
const lineSeries = (name: string, color: string, data: (number | null)[], width = 2) => ({ name, type: 'line', symbolSize: 6, lineStyle: { width, color }, itemStyle: { color }, data });

/** ICU occupancy and ED 4-hour performance by phase, for one country against all regions. */
export function countryPhases(d: DashboardData, c: CountryProfile): View {
  const all = d.by_country.all;
  return {
    option: {
      grid: { ...GRID, top: 52 }, legend: { top: 0, left: 0 }, tooltip: tip(),
      xAxis: { type: 'category', data: PHASES },
      yAxis: pctAxis({ min: 40, max: 100 }),
      series: [
        lineSeries('ICU occupancy', CONTEXT, c.phases.map((x) => x.icu), 3),
        lineSeries('ICU, all regions', CONTEXT, all.phases.map((x) => x.icu), 1),
        lineSeries('ED within 4 hours', COLORS.blue, c.phases.map((x) => x.ed), 3),
        lineSeries('ED, all regions', COLORS.blue, all.phases.map((x) => x.ed), 1),
      ].map((s, i) => (i % 2 ? { ...s, lineStyle: { ...s.lineStyle, type: 'dashed' }, symbol: 'none' } : s)),
    },
    table: {
      columns: ['Phase', `${c.country} ICU %`, 'All regions ICU %', `${c.country} ED %`, 'All regions ED %'],
      rows: PHASES.map((p, i) => [p, c.phases[i].icu, all.phases[i].icu, c.phases[i].ed, all.phases[i].ed]),
    },
  };
}

/** Excess deaths by quarter, one country against all regions. */
export function countryExcess(d: DashboardData, c: CountryProfile): View {
  const q = d.by_country.quarters;
  const top = c.excess_quarters.indexOf(Math.max(...c.excess_quarters));
  return {
    option: {
      grid: { ...GRID, top: 44 }, legend: { top: 0, left: 0 }, tooltip: tip(' per 100,000', 1),
      xAxis: { type: 'category', data: q, axisLabel: { formatter: quarterLabel, interval: 0 } },
      yAxis: { type: 'value', boundaryGap: [0, '20%'] },
      series: [
        { name: c.country, type: 'bar', barWidth: '70%', itemStyle: { color: SUBJECT }, data: c.excess_quarters, markArea: phaseBands(d.shock.quarters), markPoint: callout([{ x: q[top], y: c.excess_quarters[top], text: `Peak ${c.excess_quarters[top].toFixed(1)}, ${q[top]}` }], { dot: false }) },
        { ...lineSeries('All regions', COLORS.body, d.by_country.all.excess_quarters), showSymbol: false, lineStyle: { color: COLORS.body, type: 'dashed', width: 2 } },
      ],
    },
    table: { columns: ['Quarter', `${c.country} per 100,000`, 'All regions per 100,000'], rows: q.map((x, i) => [x, c.excess_quarters[i], d.by_country.all.excess_quarters[i]]) },
  };
}

/** A yearly measure for the country, all regions and the EU members. */
function countryYears(d: DashboardData, c: CountryProfile, key: 'wait' | 'spend' | 'burnout' | 'vacancy', unit: string, axis: Record<string, unknown>): View {
  const cuts = CUTS(c, d);
  const years = c.years.map((y) => String(y.year));
  return {
    option: {
      grid: { ...GRID, top: 44 }, legend: { top: 0, left: 0 }, tooltip: tip(unit, key === 'spend' ? 0 : 1),
      xAxis: { type: 'category', data: years },
      yAxis: { type: 'value', ...axis },
      series: cuts.map(([name, prof, color], i) => lineSeries(name, color, prof.years.map((y) => y[key]), i === 0 ? 3 : 2)).map((s, i) => (i === 2 ? { ...s, lineStyle: { ...s.lineStyle, type: 'dashed' } } : s)),
    },
    table: { columns: ['Year', ...cuts.map(([name]) => name)], rows: years.map((y, i) => [y, ...cuts.map(([, prof]) => prof.years[i][key])]) },
  };
}

export const countryWaits = (d: DashboardData, c: CountryProfile) => countryYears(d, c, 'wait', ' weeks', { min: 0 });
export const countryVacancy = (d: DashboardData, c: CountryProfile) => countryYears(d, c, 'vacancy', '%', { min: 0, axisLabel: { formatter: '{value}%' } });
export const countryBurnout = (d: DashboardData, c: CountryProfile) => countryYears(d, c, 'burnout', '', { min: 40, max: 85 });

/** Does any country measure line up with recovery? Correlations with and without the United Kingdom. */
export function recoveryDrivers(d: DashboardData): View {
  const rows = d.electives.drivers;
  return {
    option: {
      grid: { ...GRID, top: 44, right: 24, bottom: 30 }, legend: { top: 0, left: 0 },
      tooltip: {
        trigger: 'item',
        formatter: (p: { seriesIndex: number; dataIndex: number }) => {
          const r = rows[p.dataIndex];
          return p.seriesIndex === 0 ? `<b>${r.measure}</b><br/>32 countries: r = ${withCi(r.all, r.all_ci)}` : `<b>${r.measure}</b><br/>Without the UK: r = ${withCi(r.all_no_uk, r.all_no_uk_ci)}`;
        },
      },
      xAxis: { type: 'value', min: -1, max: 1, name: 'r, with 95% interval', nameLocation: 'middle', nameGap: 24, splitLine: { show: true } },
      yAxis: { type: 'category', inverse: true, data: rows.map((r) => r.measure) },
      series: [
        { ...intervalSeries(rows.map((r) => r.all_ci), { name: '32 countries', values: rows.map((r) => r.all), horizontal: true, color: CONTEXT, offset: -0.16 }),
          markLine: { silent: true, symbol: 'none', lineStyle: { color: COLORS.muted, type: 'solid', width: 1 }, label: { show: false }, data: [{ xAxis: 0 }] } },
        intervalSeries(rows.map((r) => r.all_no_uk_ci), { name: 'Without the United Kingdom', values: rows.map((r) => r.all_no_uk), horizontal: true, color: SUBJECT, offset: 0.16 }),
      ],
    },
    table: {
      columns: ['Country measure', 'r, 32 countries (95% CI)', 'Rank r, 32 countries', 'r, without the UK (95% CI)', 'r, high income (95% CI)', 'r, high income without the UK (95% CI)'],
      rows: rows.map((r) => [r.measure, withCi(r.all, r.all_ci), r.all_rank, withCi(r.all_no_uk, r.all_no_uk_ci), withCi(r.high, r.high_ci), withCi(r.high_no_uk, r.high_no_uk_ci)]),
    },
  };
}

/** Vacancy rate against recovery, one dot per country; the United Kingdom stands alone. */
export function vacancyRecovery(d: DashboardData): View {
  const pts = d.electives.drivers_scatter;
  type Pt = (typeof pts)[number];
  const groups: ((p: Pt) => boolean)[] = [(p) => p.high_income && p.country !== UK, (p) => !p.high_income, (p) => p.country === UK];
  const group = (name: string, color: string, i: number, size = 9) => ({
    name, type: 'scatter', symbolSize: size, itemStyle: { color }, data: pts.filter(groups[i]).map((p) => [p.vacancy, p.recovery, p.country]),
    // The country pointed at grows and shows its name; the others step back.
    emphasis: { focus: 'self', scale: 1.6, label: { show: true, position: 'top', color: COLORS.body, fontSize: 11, textBorderColor: COLORS.surface, textBorderWidth: 3, formatter: (p: { data: [number, number, string] }) => p.data[2] } },
    blur: { itemStyle: { opacity: 0.25 } },
  });
  return {
    option: {
      grid: { ...GRID, top: 64, bottom: 28 }, legend: { top: 0, left: 0 },
      tooltip: { trigger: 'item', formatter: (p: { data: [number, number, string] }) => `${p.data[2]}<br/>Vacancies ${p.data[0].toFixed(1)}%, 2024 wait ${p.data[1].toFixed(2)}× 2019` },
      xAxis: { type: 'value', name: 'vacancy rate, 2022–2024', nameLocation: 'middle', nameGap: 24, min: 4, axisLabel: { formatter: '{value}%' } },
      yAxis: { type: 'value', name: '2024 wait ÷ 2019', nameTextStyle: { align: 'left' }, min: 0.8 },
      series: [
        group('High income', CONTEXT, 0),
        { ...group('Other income groups', 'transparent', 1), itemStyle: { color: 'transparent', borderColor: CONTEXT, borderWidth: 1.5 } },
        { ...group(UK, SUBJECT, 2, 14), label: { show: true, position: 'left', color: COLORS.body, formatter: 'United Kingdom' } },
      ],
    },
    marks: groups.flatMap((f, i) => marksOf(pts.filter(f).map((p) => p.country), i)),
    table: {
      columns: ['Country', 'Vacancy rate 2022–2024 %', '2024 wait ÷ 2019', 'High income'],
      rows: [...pts].sort((a, b) => b.vacancy - a.vacancy).map((p) => [p.country, p.vacancy, p.recovery, p.high_income ? 'yes' : 'no']),
    },
  };
}

/** Beds and all-cause deaths per 1,000 by year: the measures that move slowly. */
export function slowMeasures(d: DashboardData): View {
  const rows = d.shock.slow_by_year;
  return {
    option: {
      tooltip: tip('', 2),
      ...twoPanels(rows.map((r) => String(r.year)),
        { name: 'Beds per 1,000', yAxis: { min: 3.5, max: 4, interval: 0.25 }, series: [{ name: 'Beds per 1,000', type: 'line', symbolSize: 6, lineStyle: { width: 2, color: COLORS.blue }, itemStyle: { color: COLORS.blue }, data: rows.map((r) => r.beds) }] },
        { name: 'All-cause deaths per 1,000', yAxis: { min: 8, max: 9.5, interval: 0.5 }, series: [{ name: 'All-cause deaths per 1,000', type: 'line', symbolSize: 6, lineStyle: { width: 2, color: COLORS.blue }, itemStyle: { color: COLORS.blue }, data: rows.map((r) => r.mortality) }] }),
    },
    table: { columns: ['Year', 'Beds per 1,000', 'All-cause deaths per 1,000'], rows: rows.map((r) => [String(r.year), r.beds, r.mortality]) },
  };
}
