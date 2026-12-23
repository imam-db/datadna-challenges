// Pure functions: dashboard data in, chart option and the same numbers as a table out.
// Every chart card can show its table instead of the chart ("Table" switch).
import type { EChartsCoreOption } from '../charts/echarts';
import { COLORS } from '../charts/echarts';
import type { Mark } from './linked';
import { ciRange, intervalSeries, withCi } from './panels';
import type { DashboardData } from './types';

export type Cell = string | number | null;
export interface Table {
  columns: string[];
  rows: Cell[][];
}
export interface View {
  option: EChartsCoreOption;
  table: Table;
  /** Where each store is drawn (lib/linked.ts). */
  marks?: Mark[];
}

// One meaning per colour (ADR 0010): blue is what the title is about, grey what it is compared with,
// red and green only where the finding judges.
const SUBJECT = COLORS.blue;
const CONTEXT = COLORS.slate;
/** A second grey, for what is furthest from the title: 5:1 on the card, so its labels stay readable. */
const OTHER = '#7c8794';
/** Before, where the hue already names the group: stores in blue, the comparison sites in grey. */
const SUBJECT_BEFORE = '#2a6680';
const CONTEXT_BEFORE = '#4a565d';

interface P { dataIndex: number }
/** One dot a store: the one pointed at grows and shows its name, the others step back. */
const storeDots = (names: string[], focus: 'self' | 'none' = 'self') => ({
  type: 'scatter',
  emphasis: { focus, scale: 1.6, label: { show: true, position: 'top', color: COLORS.body, fontSize: 11, textBorderColor: COLORS.surface, textBorderWidth: 3, formatter: (p: P) => names[p.dataIndex] } },
  blur: { itemStyle: { opacity: 0.25 } },
});
const marksOf = (names: string[], seriesIndex = 0): Mark[] => names.map((name, dataIndex) => ({ name, dataIndex, seriesIndex }));

const GRID = { left: 8, right: 36, top: 36, bottom: 8, containLabel: true };
export const pct = (v: number | null | undefined, digits = 1) => (v === null || v === undefined ? '–' : `${v.toFixed(digits)}%`);
export const pp = (v: number) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(1)} pts`;
const pctAxis = { type: 'value', axisLabel: { formatter: '{value}%' } } as const;
const tooltipPct = { trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: (v: unknown) => (typeof v === 'number' ? `${v.toFixed(1)}%` : String(v)) } as const;

const PRE = 'Pre-Reset';
const POST = 'Post-Reset';
const SITE_TYPES = ['Store', 'Distribution Centre', 'Contact Centre', 'Head Office'];
const GROUP_COLORS: Record<string, string> = { Stores: SUBJECT, 'Comparison sites': CONTEXT, 'Head Office': OTHER };

/** Rolling three-month voluntary turnover for stores, the comparison sites and head office, with the transition quarter shaded. */
export function turnoverTrend(d: DashboardData): View {
  const groups = ['Stores', 'Comparison sites', 'Head Office'];
  const months = [...new Set(d.reset.monthly.map((m) => m.month))].sort();
  const value = (g: string, m: string) => d.reset.monthly.find((x) => x.group === g && x.month === m)?.rolling3_pct ?? null;
  return {
    option: {
      grid: { ...GRID, top: 44 },
      legend: { top: 0, left: 0 },
      tooltip: tooltipPct,
      xAxis: { type: 'category', data: months, axisLabel: { interval: 0, formatter: (v: string) => (v.endsWith('-01') || v.endsWith('-07') ? v : '') } },
      yAxis: pctAxis,
      series: groups.map((g, i) => ({
        name: g, type: 'line', showSymbol: false, smooth: 0.2, connectNulls: false,
        lineStyle: { width: g === 'Stores' ? 3 : 2, color: GROUP_COLORS[g] }, itemStyle: { color: GROUP_COLORS[g] },
        data: months.map((m) => value(g, m)),
        ...(i === 0 ? {
          markArea: {
            silent: true, itemStyle: { color: 'rgba(255,255,255,0.05)' },
            label: { color: COLORS.muted, fontSize: 10, position: 'insideTop' },
            data: [[{ name: 'Reset rolled out', xAxis: '2025-04' }, { xAxis: '2025-06' }]],
          },
        } : {}),
      })),
    },
    table: {
      columns: ['Month', ...groups.map((g) => `${g} (rolling 3 months)`)],
      rows: months.map((m) => [m, ...groups.map((g) => value(g, m))]),
    },
  };
}

/** Pre-Reset against Post-Reset voluntary turnover by site type. */
export function resetBySiteType(d: DashboardData): View {
  const v = (t: string, p: string) => d.reset.by_site_type.find((x) => x.site_type === t && x.period === p)?.turnover_pct ?? null;
  return {
    option: {
      grid: GRID, legend: { top: 0, left: 0 }, tooltip: tooltipPct,
      xAxis: { type: 'category', data: SITE_TYPES },
      yAxis: pctAxis,
      series: [
        { name: PRE, type: 'bar', itemStyle: { color: CONTEXT }, data: SITE_TYPES.map((t) => v(t, PRE)), label: { show: true, position: 'top', color: COLORS.muted, formatter: (p: { value: number }) => `${p.value.toFixed(1)}%` } },
        { name: POST, type: 'bar', itemStyle: { color: SUBJECT }, data: SITE_TYPES.map((t) => v(t, POST)), label: { show: true, position: 'top', color: COLORS.body, formatter: (p: { value: number }) => `${p.value.toFixed(1)}%` } },
      ],
    },
    table: {
      columns: ['Site type', 'Pre-Reset', 'Post-Reset', 'Change (points)'],
      rows: SITE_TYPES.map((t) => [t, v(t, PRE), v(t, POST), Math.round(((v(t, POST) ?? 0) - (v(t, PRE) ?? 0)) * 10) / 10]),
    },
  };
}

/** Each store's change in voluntary turnover, Pre-Reset to Post-Reset, sorted. */
export function storeChanges(d: DashboardData): View {
  const stores = [...d.reset.per_store].sort((a, b) => b.change - a.change);
  return {
    option: {
      // Past 40 names ECharts measures only some of them, so the longest store names need extra room on the left.
      grid: { ...GRID, left: 38, top: 24, bottom: 28 },
      tooltip: {
        trigger: 'axis', axisPointer: { type: 'shadow' },
        formatter: (ps: { dataIndex: number }[]) => {
          const s = stores[ps[0].dataIndex];
          return `<b>${s.site}</b> (${s.format})<br/>${s.pre.toFixed(1)}% → ${s.post.toFixed(1)}%: ${pp(s.change)}<br/>About ${Math.round(s.headcount)} colleagues`;
        },
      },
      xAxis: { type: 'value', axisLabel: { formatter: '{value}' }, name: 'points', nameLocation: 'middle', nameGap: 24 },
      yAxis: { type: 'category', data: stores.map((s) => s.site), triggerEvent: true, axisLabel: { fontSize: 10, interval: 0 } },
      series: [{
        type: 'bar', barWidth: '70%', emphasis: { focus: 'self' }, blur: { itemStyle: { opacity: 0.3 } },
        data: stores.map((s) => ({ value: s.change, itemStyle: { color: s.change > 0 ? COLORS.bad : SUBJECT } })),
        markLine: { silent: true, symbol: 'none', lineStyle: { color: COLORS.body, type: 'dashed' }, label: { formatter: 'Comparison sites', color: COLORS.body, fontSize: 10 }, data: [{ xAxis: d.reset.comparison_change_pp }] },
      }],
    },
    marks: marksOf(stores.map((s) => s.site)),
    table: {
      columns: ['Store', 'Format', 'Region', 'Pre-Reset', 'Post-Reset', 'Change (points)', 'Colleagues'],
      rows: [...stores].reverse().map((s) => [s.site, s.format, s.region, s.pre, s.post, s.change, Math.round(s.headcount)]),
    },
  };
}

/** Store voluntary leavers by reason: leavers a year per 100 colleagues, before and after. */
export function storeReasons(d: DashboardData): View {
  const rs = [...d.reset.store_reasons].sort((a, b) => a.pre_rate - b.pre_rate);
  return {
    option: {
      grid: GRID, legend: { top: 0, left: 0 },
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: (v: unknown) => `${Number(v).toFixed(1)} per 100` },
      xAxis: { type: 'value' },
      yAxis: { type: 'category', data: rs.map((r) => r.reason) },
      series: [
        { name: PRE, type: 'bar', itemStyle: { color: CONTEXT }, data: rs.map((r) => r.pre_rate) },
        { name: POST, type: 'bar', itemStyle: { color: SUBJECT }, data: rs.map((r) => r.post_rate) },
      ],
    },
    table: {
      columns: ['Reason', 'Leavers pre', 'Leavers post', 'Per 100 a year, pre', 'Per 100 a year, post', 'Share pre', 'Share post', 'Comparison sites, pre', 'Comparison sites, post'],
      rows: [...rs].reverse().map((r) => [r.reason, r.pre_n, r.post_n, r.pre_rate, r.post_rate, pct(r.pre_share), pct(r.post_share), r.cmp_pre_rate, r.cmp_post_rate]),
    },
  };
}

export const WAVES = ['October 2024', 'October 2025', 'June 2026'];

/** eNPS by survey group and wave. */
export function enpsByWave(d: DashboardData): View {
  const groups = [...new Set(d.reset.enps_by_group.map((x) => x.group))];
  const v = (g: string, w: string) => d.reset.enps_by_group.find((x) => x.group === g && x.wave === w)?.enps ?? null;
  return {
    option: {
      grid: { ...GRID, right: 150 }, legend: { type: 'scroll', orient: 'vertical', right: 0, top: 'middle' },
      tooltip: { trigger: 'axis', valueFormatter: (x: unknown) => Number(x).toFixed(1) },
      xAxis: { type: 'category', data: WAVES },
      yAxis: { type: 'value' },
      // Colour for the two groups the title names; the rest in grey (spec 2026-12-direct-labels).
      series: groups.map((g) => {
        const color = g === 'Store' ? SUBJECT : g === 'Contact Centre' ? COLORS.bad : OTHER;
        return { name: g.replace('Head Office', 'HO'), type: 'line', symbolSize: 7, lineStyle: { width: g === 'Store' ? 3 : 1.5, color }, itemStyle: { color }, data: WAVES.map((w) => v(g, w)) };
      }),
    },
    table: {
      columns: ['Group', ...WAVES, 'Responses (latest wave)'],
      rows: groups.map((g) => [g, ...WAVES.map((w) => v(g, w)), d.reset.enps_by_group.find((x) => x.group === g && x.wave === 'June 2026')?.responses ?? null]),
    },
  };
}

/** Each store's eNPS against its voluntary turnover in the six months after the survey. */
export function enpsScatter(d: DashboardData): View {
  const waves = ['October 2024', 'October 2025'];
  const colors = [CONTEXT, SUBJECT];
  const pts = d.reset.store_enps_vs_turnover.filter((x) => waves.includes(x.wave));
  const names = waves.map((w) => pts.filter((x) => x.wave === w).map((x) => x.site));
  return {
    option: {
      grid: { ...GRID, top: 40, bottom: 28, left: 16 }, legend: { top: 0, left: 0 },
      tooltip: {
        trigger: 'item',
        formatter: (p: { data: [number, number, string]; seriesName: string }) => `<b>${p.data[2]}</b> · ${p.seriesName}<br/>eNPS ${p.data[0].toFixed(1)}<br/>Turnover next 6 months ${p.data[1].toFixed(1)}%`,
      },
      xAxis: { type: 'value', name: 'Store eNPS', nameLocation: 'middle', nameGap: 24 },
      yAxis: pctAxis,
      series: waves.map((w, i) => ({
        name: `${w} (r = ${withCi(d.reset.store_enps_corr[w].pearson_r, d.reset.store_enps_corr[w].pearson_ci)}, ${d.reset.store_enps_corr[w].stores} stores)`,
        // A store has a dot in each wave: with focus, marking the second would dim the first.
        ...storeDots(names[i], 'none'), symbolSize: 8, itemStyle: { color: colors[i], opacity: 0.85 },
        data: pts.filter((x) => x.wave === w).map((x) => [x.enps, x.turnover_next6_pct, x.site]),
      })),
    },
    marks: names.flatMap((n, i) => marksOf(n, i)),
    table: {
      columns: ['Store', 'Wave', 'Responses', 'eNPS', 'Turnover, next 6 months'],
      rows: pts.map((x) => [x.site, x.wave, x.responses, x.enps, x.turnover_next6_pct]),
    },
  };
}

/** Adds a whisker series (95% intervals) to a one-grid bar chart; bar value labels move inside so the whisker stays clear. */
function withWhiskers(option: EChartsCoreOption, whiskers: Record<string, unknown>): EChartsCoreOption {
  const o = option as { series: Record<string, unknown>[] };
  const series = o.series.map((s) => (s.label ? { ...s, label: { ...(s.label as object), position: 'insideBottom', color: COLORS.surface } } : s));
  return { ...option, series: [...series, whiskers] } as EChartsCoreOption;
}

function simpleBars(labels: string[], values: (number | null)[], opts: { color?: string | ((i: number) => string); horizontal?: boolean; percent?: boolean; unit?: string; markLine?: { value: number; label: string } } = {}): EChartsCoreOption {
  const { color = SUBJECT, horizontal = false, percent = true, unit = '', markLine } = opts;
  const fmt = (v: number) => (percent ? `${v.toFixed(1)}%` : `${v}${unit}`);
  // Vertical bars: wrap long labels instead of letting them overlap.
  const cat = { type: 'category', data: labels, axisLabel: horizontal ? { interval: 0 } : { interval: 0, width: 78, overflow: 'break', lineHeight: 13 } };
  const val = percent ? pctAxis : { type: 'value' };
  return {
    grid: { ...GRID, right: 48 },
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: (v: unknown) => (typeof v === 'number' ? fmt(v) : String(v)) },
    xAxis: horizontal ? val : cat,
    yAxis: horizontal ? { ...cat, inverse: true } : val,
    series: [{
      type: 'bar', barMaxWidth: 46,
      data: values.map((v, i) => ({ value: v, itemStyle: { color: typeof color === 'function' ? color(i) : color } })),
      label: { show: true, position: horizontal ? 'right' : 'top', color: COLORS.body, formatter: (p: { value: number }) => fmt(p.value) },
      ...(markLine ? {
        markLine: { silent: true, symbol: 'none', lineStyle: { color: COLORS.muted, type: 'dashed' }, label: { formatter: markLine.label, color: COLORS.body, textBorderColor: COLORS.surface, textBorderWidth: 3, fontSize: 10, position: horizontal ? 'end' : 'insideEndTop' }, data: [horizontal ? { xAxis: markLine.value } : { yAxis: markLine.value }] },
      } : {}),
    }],
  };
}

/** Voluntary leavers by length of service at exit. */
export function tenureAtExit(d: DashboardData): View {
  const t = d.turnover.tenure_at_exit;
  const firstYear = (i: number) => (i < 3 ? SUBJECT : CONTEXT);
  return {
    option: simpleBars(t.map((x) => x.band), t.map((x) => x.leavers), { color: firstYear, percent: false }),
    table: { columns: ['Service at exit', 'Voluntary leavers'], rows: t.map((x) => [x.band, x.leavers]) },
  };
}

/** First-year resignation rate by recruitment source (hires Jan 2024 to Sep 2025). */
export function firstYearBySource(d: DashboardData): View {
  const s = d.turnover.first_year_by_source;
  return {
    option: withWhiskers(
      simpleBars(s.map((x) => x.source), s.map((x) => x.rate_pct), { color: (i) => (i === 0 ? SUBJECT : CONTEXT), markLine: { value: d.turnover.first_year_cohort.rate_pct, label: 'All hires' } }),
      intervalSeries(s.map((x) => x.ci), { name: '95% interval', color: COLORS.body }),
    ),
    table: {
      columns: ['Source', 'Hires', 'Resigned in first year', 'Rate', '95% interval', 'Rate, store hires only'],
      rows: s.map((x) => [x.source, x.hires, x.resigned, x.rate_pct, ciRange(x.ci, 1), d.turnover.first_year_by_source_stores[x.source]?.rate_pct ?? null]),
    },
  };
}

/** Voluntary turnover by age band, whole window. */
export function byAgeBand(d: DashboardData): View {
  const a = d.turnover.by_age_band;
  return {
    option: simpleBars(a.map((x) => x.age_band), a.map((x) => x.turnover_pct), { color: (i) => (i === 0 ? SUBJECT : CONTEXT) }),
    table: { columns: ['Age band', 'Voluntary leavers', 'Average headcount', 'Annualised turnover'], rows: a.map((x) => [x.age_band, x.leavers, x.avg_headcount, x.turnover_pct]) },
  };
}

/** Median days to fill by job family. */
export function timeToFill(d: DashboardData): View {
  const f = d.recruitment.time_to_fill_by_family;
  return {
    option: simpleBars(f.map((x) => x.job_family), f.map((x) => x.median_days), { horizontal: true, percent: false, unit: ' days', color: (i) => (i === f.length - 1 ? SUBJECT : CONTEXT), markLine: { value: d.recruitment.median_days_to_fill, label: 'Company' } }),
    table: { columns: ['Job family', 'Filled', 'Median days', 'Mean days', 'Median days, external only'], rows: f.map((x) => [x.job_family, x.filled, x.median_days, x.mean_days, x.median_days_external]) },
  };
}

/** Offer acceptance by external source. */
export function offerAcceptance(d: DashboardData): View {
  const s = d.recruitment.by_source.filter((x) => x.source !== 'Internal');
  return {
    option: { ...simpleBars(s.map((x) => x.source), s.map((x) => x.acceptance_pct), { color: (i) => (i === 0 ? SUBJECT : CONTEXT) }), yAxis: { ...pctAxis, min: 60 } },
    table: {
      columns: ['Source', 'Applications', 'Screened', 'Interviewed', 'Offers', 'Accepted', 'Acceptance', 'Median days to fill'],
      rows: d.recruitment.by_source.map((x) => [x.source, x.applications, x.screened, x.interviewed, x.offers, x.offers_accepted, x.acceptance_pct, x.median_days_to_fill]),
    },
  };
}

/** Absence rate by site type and shift, against the company rate. */
export function absenceBySiteShift(d: DashboardData): View {
  const rows = [...d.absence.by_site_type_shift].sort((a, b) => b.rate_pct - a.rate_pct);
  const label = (x: { site_type: string; shift: string }) => (x.site_type === 'Distribution Centre' ? `Distribution Centre, ${x.shift.toLowerCase()}` : x.site_type);
  return {
    option: simpleBars(rows.map(label), rows.map((x) => x.rate_pct), {
      horizontal: true,
      color: (i) => (rows[i].shift === 'Night' ? SUBJECT : CONTEXT),
      markLine: { value: d.absence.company_rate_pct, label: `Company ${d.absence.company_rate_pct.toFixed(2)}%` },
    }),
    table: { columns: ['Site type and shift', 'Days lost', 'Days available', 'Absence rate'], rows: rows.map((x) => [label(x), x.days_lost, x.days_available, x.rate_pct]) },
  };
}

/** Absence rate by quarter of the year, one line per year. */
export function absenceByQuarter(d: DashboardData): View {
  const years = [...new Set(d.absence.by_year_quarter.map((x) => x.year))].sort();
  const qs = [1, 2, 3, 4];
  const v = (y: number, q: number) => d.absence.by_year_quarter.find((x) => x.year === y && x.quarter === q)?.rate_pct ?? null;
  // Earlier years in greys, the latest in blue (spec 2026-12-direct-labels).
  const colors = years.map((_, i) => (i === years.length - 1 ? SUBJECT : i === years.length - 2 ? CONTEXT : OTHER));
  return {
    option: {
      grid: GRID, legend: { top: 0, left: 0 },
      tooltip: { trigger: 'axis', valueFormatter: (x: unknown) => (typeof x === 'number' ? `${x.toFixed(2)}%` : '–') },
      xAxis: { type: 'category', data: qs.map((q) => `Q${q}`) },
      yAxis: { ...pctAxis, min: 0 },
      series: years.map((y, i) => ({ name: String(y), type: 'line', symbolSize: 7, itemStyle: { color: colors[i] }, lineStyle: { color: colors[i] }, data: qs.map((q) => v(y, q)) })),
    },
    table: {
      columns: ['Quarter', ...years.map(String), 'All years'],
      rows: qs.map((q) => [`Q${q}`, ...years.map((y) => v(y, q)), d.absence.by_quarter.find((x) => x.quarter === q)?.rate_pct ?? null]),
    },
  };
}

/** Share of days lost by absence reason. */
export function absenceReasons(d: DashboardData): View {
  const r = d.absence.reasons;
  return {
    option: simpleBars(r.map((x) => x.reason), r.map((x) => x.share_pct), { horizontal: true, color: (i) => (i < 2 ? SUBJECT : CONTEXT) }),
    table: { columns: ['Reason', 'Spells', 'Days lost', 'Share of days lost'], rows: r.map((x) => [x.reason, x.spells, x.days_lost, x.share_pct]) },
  };
}

/** Pay gap within each grade (G8 has one colleague and is left out). */
export function gapByGrade(d: DashboardData): View {
  const g = d.pay.by_grade.filter((x) => x.gap_pct !== null);
  return {
    option: {
      ...simpleBars(g.map((x) => x.grade), g.map((x) => x.gap_pct), { markLine: { value: d.pay.median_gap_pct, label: `Company ${d.pay.median_gap_pct.toFixed(1)}%` } }),
      yAxis: { ...pctAxis, min: -2, max: 8 },
    },
    table: {
      columns: ['Grade', 'Level', 'Colleagues', 'Women', 'Men', 'Median, men (£/h)', 'Median, women (£/h)', 'Gap'],
      rows: d.pay.by_grade.map((x) => [x.grade, x.level, x.colleagues, x.women, x.men, x.median_male, x.median_female, x.gap_pct]),
    },
  };
}

/** Share of women in each grade. */
export function womenByGrade(d: DashboardData): View {
  const g = d.pay.by_grade.filter((x) => x.colleagues > 1);
  return {
    option: {
      ...simpleBars(g.map((x) => x.grade), g.map((x) => x.women_pct), { color: (i) => (['G2', 'G3', 'G4'].includes(g[i].grade) ? CONTEXT : SUBJECT), markLine: { value: d.pay.women_pct, label: `All colleagues ${d.pay.women_pct.toFixed(1)}%` } }),
      yAxis: { ...pctAxis, min: 0, max: 100 },
    },
    table: { columns: ['Grade', 'Level', 'Colleagues', 'Women'], rows: g.map((x) => [x.grade, x.level, x.colleagues, x.women_pct]) },
  };
}

/** Share of women by site type and shift, with the median hourly rate. */
export function womenBySite(d: DashboardData): View {
  const rows = d.pay.by_site_type_shift;
  const label = (x: { site_type: string; shift: string }) => (x.site_type === 'Distribution Centre' ? `Distribution Centre, ${x.shift.toLowerCase()}` : x.site_type);
  return {
    option: { ...simpleBars(rows.map(label), rows.map((x) => x.women_pct), { horizontal: true, color: (i) => (rows[i].site_type === 'Distribution Centre' ? SUBJECT : CONTEXT) }), xAxis: { ...pctAxis, min: 0, max: 100 } },
    table: { columns: ['Site type and shift', 'Women', 'Men', 'Share of women', 'Median hourly rate (£)'], rows: rows.map((x) => [label(x), x.women, x.men, x.women_pct, x.median_hourly]) },
  };
}

/** First-year and longer-serving voluntary turnover, before and after the reset, stores against the comparison sites. */
export function earlyLeaversByPeriod(d: DashboardData): View {
  const rows = d.turnover.by_service_period;
  const label = (x: { group: string; service: string }) => `${x.group === 'Stores' ? 'Stores' : 'Comparison'}, ${x.service === 'First year' ? 'first year' : '1 year +'}`;
  const order = [...rows].sort((a, b) => (a.group === b.group ? (a.service === 'First year' ? -1 : 1) : a.group === 'Stores' ? -1 : 1));
  return {
    option: {
      grid: { ...GRID, top: 48 }, legend: { top: 0, left: 0 }, tooltip: tooltipPct,
      xAxis: { type: 'category', data: order.map(label), axisLabel: { interval: 0, width: 90, overflow: 'break', lineHeight: 13 } },
      yAxis: pctAxis,
      series: [
        { name: PRE, type: 'bar', itemStyle: { color: CONTEXT }, data: order.map((x) => x.pre), label: { show: true, position: 'top', color: COLORS.muted, formatter: (p: { value: number }) => `${p.value.toFixed(1)}%` } },
        { name: POST, type: 'bar', itemStyle: { color: SUBJECT }, data: order.map((x) => x.post), label: { show: true, position: 'top', color: COLORS.body, formatter: (p: { value: number }) => `${p.value.toFixed(1)}%` } },
      ],
    },
    table: { columns: ['Group', 'Service', 'Pre-Reset', 'Post-Reset', 'Change (points)'], rows: order.map((x) => [x.group, x.service, x.pre, x.post, Math.round((x.post - x.pre) * 10) / 10]) },
  };
}

/** Voluntary turnover by age band, before and after, stores against the comparison sites. */
export function ageByPeriod(d: DashboardData): View {
  const bands = [...new Set(d.turnover.by_age_period.map((x) => x.age_band))];
  const v = (g: string, b: string, k: 'pre' | 'post') => d.turnover.by_age_period.find((x) => x.group === g && x.age_band === b)?.[k] ?? null;
  const series: [string, string, 'pre' | 'post', string][] = [
    ['Stores, pre', 'Stores', 'pre', SUBJECT_BEFORE], ['Stores, post', 'Stores', 'post', SUBJECT],
    ['Comparison, pre', 'Comparison sites', 'pre', CONTEXT_BEFORE], ['Comparison, post', 'Comparison sites', 'post', CONTEXT],
  ];
  return {
    option: {
      grid: { ...GRID, top: 44 }, legend: { top: 0, left: 0 }, tooltip: tooltipPct,
      xAxis: { type: 'category', data: bands },
      yAxis: pctAxis,
      series: series.map(([name, g, k, color]) => ({ name, type: 'bar', itemStyle: { color }, data: bands.map((b) => v(g, b, k)) })),
    },
    table: {
      columns: ['Age band', 'Stores, Pre-Reset', 'Stores, Post-Reset', 'Comparison sites, Pre-Reset', 'Comparison sites, Post-Reset'],
      rows: bands.map((b) => [b, v('Stores', b, 'pre'), v('Stores', b, 'post'), v('Comparison sites', b, 'pre'), v('Comparison sites', b, 'post')]),
    },
  };
}

export const STATEMENTS: [keyof DashboardData['reset']['questions'][number], string][] = [
  ['q_rota_hours', 'Rota and hours work for me'], ['q_fair_pay', 'I am paid fairly'], ['q_career', 'I can see a future here'],
  ['q_manager', 'My manager supports me'], ['q_wellbeing', 'I can manage my wellbeing'],
];

/** Store colleagues' average score (1–5) on each survey statement, per wave. */
export function storeStatements(d: DashboardData): View {
  const q = (g: string, w: string) => d.reset.questions.find((x) => x.group === g && x.wave === w);
  const colors = [CONTEXT_BEFORE, CONTEXT, SUBJECT];
  return {
    option: {
      grid: { ...GRID, top: 44 }, legend: { top: 0, left: 0 },
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: (x: unknown) => Number(x).toFixed(2) },
      xAxis: { type: 'category', data: STATEMENTS.map(([, l]) => l), axisLabel: { interval: 0, width: 90, overflow: 'break', lineHeight: 13 } },
      yAxis: { type: 'value', min: 1, max: 5, interval: 1 },
      series: WAVES.map((w, i) => ({ name: w, type: 'bar', itemStyle: { color: colors[i] }, data: STATEMENTS.map(([k]) => q('Store', w)?.[k] ?? null) })),
    },
    table: {
      columns: ['Statement', ...WAVES.map((w) => `Stores, ${w}`), ...WAVES.map((w) => `Other sites, ${w}`)],
      rows: STATEMENTS.map(([k, l]) => [l, ...WAVES.map((w) => (q('Store', w)?.[k] as number) ?? null), ...WAVES.map((w) => (q('Other sites', w)?.[k] as number) ?? null)]),
    },
  };
}

/** Each store's turnover before the reset against its change, dot size by headcount. */
export function storePreVsChange(d: DashboardData): View {
  const s = d.reset.per_store;
  const size = (h: number) => Math.max(6, Math.sqrt(h) * 2.4);
  return {
    option: {
      grid: { ...GRID, top: 20, bottom: 30, left: 16 },
      tooltip: {
        trigger: 'item',
        formatter: (p: { data: [number, number, number, string] }) => `<b>${p.data[3]}</b><br/>Before ${p.data[0].toFixed(1)}%, change ${pp(p.data[1])}<br/>About ${Math.round(p.data[2])} colleagues`,
      },
      xAxis: { type: 'value', name: 'Voluntary turnover before the reset', nameLocation: 'middle', nameGap: 26, axisLabel: { formatter: '{value}%' } },
      yAxis: { type: 'value', axisLabel: { formatter: '{value}' } },
      series: [{
        ...storeDots(s.map((x) => x.site)),
        data: s.map((x) => [x.pre, x.change, x.headcount, x.site]),
        symbolSize: (v: [number, number, number]) => size(v[2]),
        itemStyle: { color: (p: { data: [number, number] }) => (p.data[1] > 0 ? COLORS.bad : SUBJECT), opacity: 0.75 },
        markLine: { silent: true, symbol: 'none', lineStyle: { color: COLORS.muted, type: 'dashed' }, label: { show: false }, data: [{ yAxis: 0 }] },
      }],
    },
    marks: marksOf(s.map((x) => x.site)),
    table: {
      columns: ['Store', 'Before', 'Change (points)', 'Colleagues'],
      rows: [...s].sort((a, b) => b.pre - a.pre).map((x) => [x.site, x.pre, x.change, Math.round(x.headcount)]),
    },
  };
}

const SITE_TYPES_ORDER = ['Store', 'Distribution Centre', 'Contact Centre', 'Head Office'];

/** Month-end headcount by site type (one month at a time, never summed across months). */
export function headcountByMonth(d: DashboardData): View {
  const rows = d.turnover.headcount_monthly;
  // Four site types without an order: the categories exception of ADR 0010.
  const colors = [COLORS.blue, COLORS.purple, COLORS.body, COLORS.slate];
  const n = (r: (typeof rows)[number], t: string) => Number(r[t] ?? 0);
  return {
    option: {
      grid: { ...GRID, top: 44 }, legend: { top: 0, left: 0 },
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      xAxis: { type: 'category', data: rows.map((r) => r.month), axisLabel: { interval: 0, formatter: (v: string) => (v.endsWith('-01') ? v.slice(0, 4) : '') } },
      yAxis: { type: 'value' },
      series: SITE_TYPES_ORDER.map((t, i) => ({ name: t, type: 'bar', stack: 'hc', barCategoryGap: '20%', itemStyle: { color: colors[i] }, data: rows.map((r) => n(r, t)) })),
    },
    table: {
      columns: ['Month', ...SITE_TYPES_ORDER, 'Total'],
      rows: rows.map((r) => [r.month, ...SITE_TYPES_ORDER.map((t) => n(r, t)), SITE_TYPES_ORDER.reduce((s, t) => s + n(r, t), 0)]),
    },
  };
}

const RATING_ORDER = ['Not Yet Rated', 'Developing', 'Good', 'Strong', 'Outstanding'];

/** Voluntary turnover by the leaver's latest performance rating, before and after, stores against the comparison sites. */
export function ratingByPeriod(d: DashboardData): View {
  const v = (g: string, k: string, p: 'pre' | 'post') => d.performance.vol_by_rating_period.find((x) => x.group === g && x.rating === k)?.[p] ?? null;
  const series: [string, string, 'pre' | 'post', string][] = [
    ['Stores, pre', 'Stores', 'pre', SUBJECT_BEFORE], ['Stores, post', 'Stores', 'post', SUBJECT],
    ['Comparison, pre', 'Comparison sites', 'pre', CONTEXT_BEFORE], ['Comparison, post', 'Comparison sites', 'post', CONTEXT],
  ];
  return {
    option: {
      grid: { ...GRID, top: 44 }, legend: { top: 0, left: 0 }, tooltip: tooltipPct,
      xAxis: { type: 'category', data: RATING_ORDER, axisLabel: { interval: 0 } },
      yAxis: pctAxis,
      series: series.map(([name, g, p, color]) => ({ name, type: 'bar', itemStyle: { color }, data: RATING_ORDER.map((k) => v(g, k, p)) })),
    },
    table: {
      columns: ['Latest rating', 'Voluntary leavers, whole window', 'Turnover, whole window', 'Stores, Pre-Reset', 'Stores, Post-Reset', 'Comparison sites, Pre-Reset', 'Comparison sites, Post-Reset'],
      rows: RATING_ORDER.map((k) => {
        const all = d.performance.vol_by_rating.find((x) => x.rating === k);
        return [k, all?.leavers ?? null, all?.turnover_pct ?? null, v('Stores', k, 'pre'), v('Stores', k, 'post'), v('Comparison sites', k, 'pre'), v('Comparison sites', k, 'post')];
      }),
    },
  };
}

/** Voluntary and involuntary turnover before and after the reset, stores against the comparison sites. */
export function leaverTypesByPeriod(d: DashboardData): View {
  const rows = d.performance.involuntary.by_period.filter((x) => x.kind !== 'All leavers');
  const label = (x: { group: string; kind: string }) => `${x.group === 'Stores' ? 'Stores' : 'Comparison'}, ${x.kind.toLowerCase()}`;
  const lbl = (color: string) => ({ show: true, position: 'top', color, formatter: (p: { value: number }) => `${p.value.toFixed(1)}%` });
  return {
    option: {
      grid: { ...GRID, top: 48 }, legend: { top: 0, left: 0 }, tooltip: tooltipPct,
      xAxis: { type: 'category', data: rows.map(label), axisLabel: { interval: 0, width: 90, overflow: 'break', lineHeight: 13 } },
      yAxis: pctAxis,
      series: [
        { name: PRE, type: 'bar', itemStyle: { color: CONTEXT }, data: rows.map((x) => x.pre), label: lbl(COLORS.muted) },
        { name: POST, type: 'bar', itemStyle: { color: SUBJECT }, data: rows.map((x) => x.post), label: lbl(COLORS.body) },
      ],
    },
    table: {
      columns: ['Group', 'Leaver type', 'Pre-Reset', 'Post-Reset', 'Change (points)'],
      rows: d.performance.involuntary.by_period.map((x) => [x.group, x.kind, x.pre, x.post, Math.round((x.post - x.pre) * 10) / 10]),
    },
  };
}
