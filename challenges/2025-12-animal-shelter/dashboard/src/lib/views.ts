// Pure functions: dashboard data in, chart option and the same numbers as a table out.
// Every chart card can show its table instead of the chart ("Table" switch).
import type { EChartsCoreOption } from '../charts/echarts';
import { COLORS } from '../charts/echarts';
import type { Mark } from './linked';
import { ciRange, intervalSeries } from './panels';
import type { DashboardData, Share } from './types';

export type Cell = string | number | null;
export interface Table { columns: string[]; rows: Cell[][] }
export interface View {
  option: EChartsCoreOption;
  table: Table;
  /** Names that are linked between charts (lib/linked.ts); unused here. */
  marks?: Mark[];
}

// One meaning per colour (ADR 0010): blue is what the title is about, grey what it is compared with.
const SUBJECT = COLORS.blue;
const CONTEXT = COLORS.slate;
const GRID = { left: 8, right: 20, top: 24, bottom: 8, containLabel: true };
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const PERCENT = { formatter: '{value}%' };

interface P { dataIndex: number }
const pc = (x: number) => `${x.toFixed(1)}%`;
const share = (s: Share) => `<b>${pc(s.pct)}</b> (95% CI ${ciRange(s.ci, 1)}), ${s.n.toLocaleString('en-GB')} animals`;
const axisName = (name: string, gap = 26) => ({ name, nameLocation: 'middle', nameGap: gap, nameTextStyle: { fontSize: 11 } });
const years = (list: { year: number }[]) => ({ type: 'category', data: list.map((y) => String(y.year)), axisLabel: { interval: 0 } });
const line = (name: string, color: string, data: number[]) => ({
  name, type: 'line', symbolSize: 6, itemStyle: { color }, lineStyle: { width: 2.5, color }, data,
});
/** Labels the first and last point of a line. */
const ends = (s: ReturnType<typeof line>, position: [string, string]) => ({
  ...s, data: s.data.map((value, i) => (i === 0 || i === s.data.length - 1 ? { value, label: { show: true, position: position[i ? 1 : 0], color: s.itemStyle.color, fontSize: 11, formatter: `${Math.round(value)}%` } } : value)),
});
const axisTip = (f: (i: number) => string, shadow = false) => ({ trigger: 'axis', ...(shadow ? { axisPointer: { type: 'shadow' } } : {}), formatter: (p: P | P[]) => f(Array.isArray(p) ? p[0].dataIndex : p.dataIndex) });

/** Live release of young kittens against adult cats. The tooltip and table have dogs too. */
export function liveRelease(d: DashboardData): View {
  const { kittens, dogs, adults: { raw: adults } } = d.cats;
  return {
    option: {
      grid: { ...GRID, top: 40 }, legend: { top: 0, left: 0 },
      tooltip: axisTip((i) => `${kittens[i].year}<br/>Young kittens: ${share(kittens[i])}<br/>Adult cats: ${share(adults[i])}<br/>Dogs: ${share(dogs[i])}`),
      xAxis: years(kittens), yAxis: { type: 'value', min: 50, max: 100, interval: 10, axisLabel: PERCENT },
      series: [
        ends(line('Young kittens', SUBJECT, kittens.map((y) => y.pct)), ['bottom', 'bottom']),
        ends(line('Adult cats', CONTEXT, adults.map((y) => y.pct)), ['top', 'bottom']),
      ],
    },
    table: { columns: ['Year', 'Young kittens (%)', '95% CI', 'Adult cats (%)', '95% CI, adult cats', 'Dogs (%)', '95% CI, dogs'], rows: kittens.map((k, i) => [String(k.year), k.pct, ciRange(k.ci, 1), adults[i].pct, ciRange(adults[i].ci, 1), dogs[i].pct, ciRange(dogs[i].ci, 1)]) },
  };
}

/** Kittens put down for being too young, by year. */
export function tooYoung(d: DashboardData): View {
  const { kittens } = d.cats;
  return {
    option: {
      grid: GRID,
      tooltip: axisTip((i) => `${kittens[i].year}<br/><b>${kittens[i].underage}</b> put down for age or weight<br/>${kittens[i].euthanised} for any reason, of ${kittens[i].n.toLocaleString('en-GB')} young kittens`, true),
      xAxis: years(kittens), yAxis: { type: 'value' },
      series: [{ name: 'Kittens', type: 'bar', barMaxWidth: 44, itemStyle: { color: SUBJECT }, label: { show: true, position: 'top', color: COLORS.body, fontSize: 11 }, data: kittens.map((k) => k.underage) }],
    },
    table: { columns: ['Year', 'Put down for age or weight', 'Put down for any reason', 'Young kittens', 'Left alive (%)'], rows: kittens.map((k) => [String(k.year), k.underage, k.euthanised, k.n, k.pct]) },
  };
}

const LATE = (m: number) => m >= 7 && m <= 11;

/** Live release of young kittens by month of arrival: late months blue, the rest grey. */
export function byMonth(d: DashboardData): View {
  const { months } = d.cats;
  const set = (late: boolean) => intervalSeries(months.map((m) => (LATE(m.month) === late ? m.ci : null)), { name: late ? 'July to November' : 'Other months', values: months.map((m) => (LATE(m.month) === late ? m.pct : null)), color: late ? SUBJECT : CONTEXT });
  return {
    option: {
      grid: { ...GRID, top: 36 }, legend: { top: 0, left: 0 },
      tooltip: { trigger: 'item', formatter: (p: P) => `Arrived in ${MONTHS[p.dataIndex]}<br/>${share(months[p.dataIndex])}` },
      xAxis: { type: 'category', data: months.map((m) => MONTHS[m.month - 1]), axisLabel: { interval: 0 } },
      yAxis: { type: 'value', min: 60, max: 100, interval: 10, axisLabel: PERCENT },
      series: [set(true), set(false)],
    },
    table: { columns: ['Month of arrival', 'Young kittens', 'Left alive (%)', '95% CI'], rows: months.map((m) => [MONTHS[m.month - 1], m.n, m.pct, ciRange(m.ci, 1)]) },
  };
}

const pair = (rows: { spring: Share; late: Share }[]) => [
  intervalSeries(rows.map((r) => r.late.ci), { name: 'July to November', values: rows.map((r) => r.late.pct), color: SUBJECT, offset: 0.13 }),
  intervalSeries(rows.map((r) => r.spring.ci), { name: 'March to June', values: rows.map((r) => r.spring.pct), color: CONTEXT, offset: -0.13 }),
];
const pairRows = (rows: { spring: Share; late: Share }[], name: (i: number) => string) => rows.map((r, i) => [name(i), r.spring.n, r.spring.pct, ciRange(r.spring.ci, 1), r.late.n, r.late.pct, ciRange(r.late.ci, 1)]);
const PAIR_COLUMNS = ['March to June, kittens', 'March to June (%)', '95% CI, March to June', 'July to November, kittens', 'July to November (%)', '95% CI, July to November'];

/** Live release by age in weeks, spring arrivals against late ones. */
export function byAge(d: DashboardData): View {
  const { weeks } = d.cats;
  const name = (i: number) => (i === 0 ? 'First week of life' : `${weeks[i].week} weeks old`);
  return {
    option: {
      grid: { ...GRID, top: 36, bottom: 30 }, legend: { top: 0, left: 0 },
      tooltip: { trigger: 'item', formatter: (p: P) => `${name(p.dataIndex)}<br/>July to November: ${share(weeks[p.dataIndex].late)}<br/>March to June: ${share(weeks[p.dataIndex].spring)}` },
      xAxis: { type: 'category', data: weeks.map((w) => String(w.week)), axisLabel: { interval: 0 }, ...axisName('Full weeks old on arrival') },
      yAxis: { type: 'value', min: 40, max: 100, interval: 10, axisLabel: PERCENT }, series: pair(weeks),
    },
    table: { columns: ['Age on arrival', ...PAIR_COLUMNS], rows: pairRows(weeks, name) },
  };
}

/** The same two seasons, year by year. */
export function seasonByYear(d: DashboardData): View {
  const { season_year: rows } = d.cats;
  return {
    option: {
      grid: { ...GRID, top: 36 }, legend: { top: 0, left: 0 },
      tooltip: { trigger: 'item', formatter: (p: P) => `${rows[p.dataIndex].year}<br/>July to November: ${share(rows[p.dataIndex].late)}<br/>March to June: ${share(rows[p.dataIndex].spring)}` },
      xAxis: years(rows), yAxis: { type: 'value', min: 60, max: 100, interval: 10, axisLabel: PERCENT }, series: pair(rows),
    },
    table: { columns: ['Year of arrival', ...PAIR_COLUMNS], rows: pairRows(rows, (i) => String(rows[i].year)) },
  };
}

/** A rate as recorded against the same rate with an equal mix of animals every year. */
function likeForLike(raw: DashboardData['dogs']['raw'], adjusted: DashboardData['dogs']['adjusted'], min: number, max: number): View {
  return {
    option: {
      grid: { ...GRID, top: 40 }, legend: { top: 0, left: 0 },
      tooltip: axisTip((i) => `${raw[i].year}<br/>As recorded: ${share(raw[i])}<br/>Like for like: <b>${pc(adjusted[i].pct)}</b> (95% CI ${ciRange(adjusted[i].ci, 1)})`),
      xAxis: years(raw), yAxis: { type: 'value', min, max, interval: 10, axisLabel: PERCENT },
      series: [ends(line('Like for like', SUBJECT, adjusted.map((y) => y.pct)), ['bottom', 'top']), ends(line('As recorded', CONTEXT, raw.map((y) => y.pct)), ['top', 'bottom'])],
    },
    table: { columns: ['Year', 'Animals', 'As recorded (%)', '95% CI', 'Like for like (%)', '95% CI, like for like'], rows: raw.map((y, i) => [String(y.year), y.n, y.pct, ciRange(y.ci, 1), adjusted[i].pct, ciRange(adjusted[i].ci, 1)]) },
  };
}
export const adultCats = (d: DashboardData) => likeForLike(d.cats.adults.raw, d.cats.adults.adjusted, 50, 90);
export const lostDogs = (d: DashboardData) => likeForLike(d.dogs.raw, d.dogs.adjusted, 10, 50);

/** Adult cats ill or injured on arrival. */
export function sickOnArrival(d: DashboardData): View {
  const rows = d.cats.adults.sick;
  return {
    option: {
      grid: GRID, tooltip: axisTip((i) => `${rows[i].year}<br/>${share(rows[i])}`, true), xAxis: years(rows), yAxis: { type: 'value', max: 80, interval: 20, axisLabel: PERCENT },
      series: [{ name: 'Ill or injured', type: 'bar', barMaxWidth: 44, itemStyle: { color: SUBJECT }, label: { show: true, position: 'top', color: COLORS.body, fontSize: 11, formatter: (p: { value: number }) => `${Math.round(p.value)}%` }, data: rows.map((y) => y.pct) }],
    },
    table: { columns: ['Year', 'Adult cats', 'Ill or injured on arrival (%)', '95% CI'], rows: rows.map((y) => [String(y.year), y.n, y.pct, ciRange(y.ci, 1)]) },
  };
}

/** How lost dogs leave: adoption against going home. The table has the other ways too. */
export function waysOut(d: DashboardData): View {
  const { home, adopted, transfer, rescue } = d.dogs.ways;
  return {
    option: {
      grid: { ...GRID, top: 40 }, legend: { top: 0, left: 0 },
      tooltip: axisTip((i) => `${home[i].year}<br/>Adopted: <b>${pc(adopted[i].pct)}</b><br/>Back home: <b>${pc(home[i].pct)}</b><br/>To another shelter: ${pc(transfer[i].pct)}<br/>To a rescue group: ${pc(rescue[i].pct)}`),
      xAxis: years(home), yAxis: { type: 'value', min: 0, max: 60, interval: 20, axisLabel: PERCENT },
      series: [ends(line('Adopted', SUBJECT, adopted.map((y) => y.pct)), ['bottom', 'top']), ends(line('Back home', CONTEXT, home.map((y) => y.pct)), ['top', 'bottom'])],
    },
    table: { columns: ['Year', 'Lost dogs', 'Adopted (%)', 'Back home (%)', 'To another shelter (%)', 'To a rescue group (%)'], rows: home.map((y, i) => [String(y.year), y.n, adopted[i].pct, y.pct, transfer[i].pct, rescue[i].pct]) },
  };
}

/** Dogs put down, for behaviour and for other reasons. */
export function behaviour(d: DashboardData): View {
  const rows = d.dogs.behaviour;
  const bar = (name: string, color: string, data: number[], label: boolean) => ({ name, type: 'bar', stack: 'dogs', barMaxWidth: 44, itemStyle: { color }, data, ...(label ? { label: { show: true, position: 'inside', color: COLORS.surface, fontSize: 11 } } : {}) });
  return {
    option: {
      grid: { ...GRID, top: 36 }, legend: { top: 0, left: 0 },
      tooltip: axisTip((i) => `${rows[i].year}<br/>For behaviour: <b>${rows[i].behaviour}</b> of ${rows[i].n} (${Math.round((rows[i].behaviour / rows[i].n) * 100)}%)`, true),
      xAxis: years(rows), yAxis: { type: 'value' },
      series: [bar('Behaviour', SUBJECT, rows.map((r) => r.behaviour), true), bar('Other reasons', CONTEXT, rows.map((r) => r.n - r.behaviour), false)],
    },
    table: { columns: ['Year', 'For behaviour', 'All dogs put down', 'Behaviour (%)'], rows: rows.map((r) => [String(r.year), r.behaviour, r.n, Math.round((r.behaviour / r.n) * 1000) / 10]) },
  };
}

/** Long stays: their share of the animals next to their share of the days. */
export function longStays(d: DashboardData): View {
  const { dog, cat } = d.space.stay;
  const rows = [{ name: 'Dogs', ...dog }, { name: 'Cats', ...cat }];
  const bar = (name: string, color: string, data: number[]) => ({ name, type: 'bar', barMaxWidth: 28, itemStyle: { color }, data, label: { show: true, position: 'right', color: COLORS.body, fontSize: 11, formatter: (p: { value: number }) => `${Math.round(p.value)}%` } });
  return {
    option: {
      grid: { ...GRID, top: 36, right: 36 }, legend: { top: 0, left: 0 },
      tooltip: axisTip((i) => `${rows[i].name} staying 60 days or more<br/><b>${rows[i].over60}</b> of ${rows[i].n.toLocaleString('en-GB')} (${pc(rows[i].over60_pct)})<br/>${pc(rows[i].over60_days)} of all days in care`, true),
      xAxis: { type: 'value', max: 80, interval: 20, axisLabel: PERCENT }, yAxis: { type: 'category', inverse: true, data: rows.map((r) => r.name) },
      series: [bar('Of the animals', CONTEXT, rows.map((r) => r.over60_pct)), bar('Of the days in care', SUBJECT, rows.map((r) => r.over60_days))],
    },
    table: { columns: ['Animals', 'Left 2023–25', 'Stayed 60 days or more', 'Share (%)', 'Share of days (%)', 'Median stay (days)', 'Average stay (days)'], rows: rows.map((r) => [r.name, r.n, r.over60, r.over60_pct, r.over60_days, r.median, r.mean]) },
  };
}

/** Arrivals in an average month. */
export function arrivals(d: DashboardData): View {
  const rows = d.space.arrivals;
  return {
    option: {
      grid: { ...GRID, top: 36 }, legend: { top: 0, left: 0 },
      tooltip: axisTip((i) => `${MONTHS[i]}, average of 2017 to 2024<br/>Young kittens: <b>${Math.round(rows[i].kittens)}</b><br/>Other cats: <b>${Math.round(rows[i].cat - rows[i].kittens)}</b><br/>Dogs: <b>${Math.round(rows[i].dog)}</b>`),
      xAxis: { type: 'category', data: MONTHS, axisLabel: { interval: 0 } }, yAxis: { type: 'value' },
      series: [line('Young kittens', SUBJECT, rows.map((r) => r.kittens)), line('Dogs', CONTEXT, rows.map((r) => r.dog))],
    },
    table: { columns: ['Month', 'Young kittens', 'All cats', 'Dogs'], rows: rows.map((r) => [MONTHS[r.month - 1], r.kittens, r.cat, r.dog]) },
  };
}

/** Animals in care on the first of each month. */
export function inCare(d: DashboardData): View {
  const rows = d.space.care;
  const plain = (s: ReturnType<typeof line>) => ({ ...s, showSymbol: false, lineStyle: { ...s.lineStyle, width: 2 } });
  const name = (m: string) => `1 ${MONTHS[Number(m.slice(5)) - 1]} ${m.slice(0, 4)}`;
  return {
    option: {
      grid: { ...GRID, top: 36 }, legend: { top: 0, left: 0 },
      tooltip: axisTip((i) => `${name(rows[i].month)}<br/>Dogs: <b>${rows[i].dog}</b><br/>Cats: <b>${rows[i].cat}</b>`),
      xAxis: { type: 'category', data: rows.map((r) => r.month), axisLabel: { interval: 0, formatter: (v: string) => (v.endsWith('-01') ? v.slice(0, 4) : '') } }, yAxis: { type: 'value' },
      series: [plain(line('Dogs', SUBJECT, rows.map((r) => r.dog))), plain(line('Cats', CONTEXT, rows.map((r) => r.cat)))],
    },
    table: { columns: ['Date', 'Dogs', 'Cats'], rows: rows.map((r) => [name(r.month), r.dog, r.cat]) },
  };
}

/** Animals placed in homes: the city's figures against this file. */
export function cityCheck(d: DashboardData): View {
  const bar = (name: string, color: string, data: number[]) => ({ name, type: 'bar', barMaxWidth: 56, itemStyle: { color }, data, label: { show: true, position: 'top', color: COLORS.body, fontSize: 11, formatter: (p: { value: number }) => p.value.toLocaleString('en-GB') } });
  return {
    option: {
      grid: { ...GRID, top: 40 }, legend: { top: 0, left: 0 }, tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      xAxis: years(d.city), yAxis: { type: 'value' },
      series: [bar('This file', SUBJECT, d.city.map((c) => c.file)), bar('The city’s figure', CONTEXT, d.city.map((c) => c.city))],
    },
    table: { columns: ['Year', 'This file', 'The city’s figure'], rows: d.city.map((c) => [String(c.year), c.file, c.city]) },
  };
}
