// Pure functions: dashboard data in, chart option and the same numbers as a table out.
// Every chart card can show its table instead of the chart ("Table" switch).
import type { EChartsCoreOption } from '../charts/echarts';
import { COLORS } from '../charts/echarts';
import type { Mark } from './linked';
import { ciRange, intervalSeries } from './panels';
import { RULES, type Tested } from './rules';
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
const LEGEND = { top: 0, left: 0 };
const PERCENT = { formatter: '{value}%' };

interface P { dataIndex: number }
const num = (x: number) => x.toLocaleString('en-GB');
const pc = (x: number) => `${x.toFixed(1)}%`;
const share = (s: Share) => `<b>${pc(s.pct)}</b> (95% CI ${ciRange(s.ci, 1)}), ${num(s.k)} of ${num(s.n)}`;
const axisTip = (f: (i: number) => string, shadow = false) => ({ trigger: 'axis', ...(shadow ? { axisPointer: { type: 'shadow' } } : {}), formatter: (p: P | P[]) => f(Array.isArray(p) ? p[0].dataIndex : p.dataIndex) });
const line = (name: string, color: string, data: number[]) => ({ name, type: 'line', symbol: 'circle', symbolSize: 6, itemStyle: { color }, lineStyle: { width: 2.5, color }, data });
type Label = { position: string; formatter?: (p: { value: number }) => string };
const bar = (name: string, color: string, data: (number | null)[], label?: Label) => ({
  name, type: 'bar', barMaxWidth: 40, itemStyle: { color }, data, ...(label ? { label: { show: true, color: COLORS.body, fontSize: 11, ...label } } : {}),
});
const round = (p: { value: number }) => `${Math.round(p.value)}%`;
const one = (p: { value: number }) => `${p.value.toFixed(1)}%`;
/** Two bar series over the same slots: a slot belongs to one of them. */
const split = (values: number[], subject: (i: number) => boolean, names: [string, string], label?: Label) => [
  { ...bar(names[0], SUBJECT, values.map((v, i) => (subject(i) ? v : null)), label), barGap: '-100%' },
  { ...bar(names[1], CONTEXT, values.map((v, i) => (subject(i) ? null : v)), label), barGap: '-100%' },
];

/** The two ways to refuse loans: defaults avoided and good borrowers refused. */
export function compareRules(d: DashboardData): View {
  const { narrow, blunt } = d.rules;
  const names = ['Defaults avoided', 'Good borrowers refused'];
  const label: Label = { position: 'top', formatter: (p) => num(p.value) };
  const tip = (i: number) => (i === 0
    ? `Defaults avoided<br/>Six profiles: <b>${num(narrow.avoided)}</b> (${pc(narrow.avoided_pct)})<br/>Two cut-offs: ${num(blunt.avoided)} (${pc(blunt.avoided_pct)})`
    : `Good borrowers refused<br/>Six profiles: <b>${num(narrow.good_refused)}</b><br/>Two cut-offs: ${num(blunt.good_refused)} (${pc(blunt.good_pct)})`);
  return {
    option: {
      grid: { ...GRID, top: 48 }, legend: LEGEND, tooltip: axisTip(tip, true),
      xAxis: { type: 'category', data: names }, yAxis: { type: 'value', max: 6000, interval: 2000, axisLabel: { formatter: (x: number) => num(x) } },
      series: [{ ...bar('Six profiles', SUBJECT, [narrow.avoided, narrow.good_refused], label), barMaxWidth: 90 }, { ...bar('Two cut-offs', CONTEXT, [blunt.avoided, blunt.good_refused], label), barMaxWidth: 90 }],
    },
    table: {
      columns: ['Rule', 'Loans refused', 'Defaults avoided', 'Defaults avoided (%)', 'Good borrowers refused', 'Good borrowers refused (%)', 'Default rate left (%)', '95% CI'],
      rows: ([['Six profiles', narrow], ['Two cut-offs', blunt], ['Only grades D to G', d.rules.grade_only], ['Only loans over 30%', d.rules.share_only]] as const)
        .map(([n, o]) => [n, o.refused, o.avoided, o.avoided_pct, o.good_refused, o.good_pct, o.left.pct, ciRange(o.left.ci, 1)]),
    },
  };
}

/** Default by the loan's share of a year's income: renters against everyone else. */
export function byShare(d: DashboardData): View {
  const rows = d.lines.by_share;
  return {
    option: {
      grid: { ...GRID, top: 40, bottom: 30 }, legend: LEGEND, tooltip: axisTip((i) => `Loan of ${rows[i].band.toLowerCase()} of income<br/>Renters: ${share(rows[i].rent)}<br/>Others: ${share(rows[i].other)}`),
      xAxis: { type: 'category', data: rows.map((r) => r.band), axisLabel: { interval: 0, formatter: (b: string) => b.replace(/^\d+–/, '').replace('Over ', '>') }, name: 'Loan, up to this share of a year’s income', nameLocation: 'middle', nameGap: 28, nameTextStyle: { fontSize: 11 } },
      yAxis: { type: 'value', max: 100, interval: 25, axisLabel: PERCENT },
      series: [line('Renters', SUBJECT, rows.map((r) => r.rent.pct)), line('Homeowners and others', CONTEXT, rows.map((r) => r.other.pct))],
    },
    table: { columns: ['Loan, share of income', 'Renters', 'Default (%)', '95% CI', 'Others', 'Default, others (%)', '95% CI, others'], rows: rows.map((r) => [r.band, r.rent.n, r.rent.pct, ciRange(r.rent.ci, 1), r.other.n, r.other.pct, ciRange(r.other.ci, 1)]) },
  };
}

/** Default by grade: D to G in blue. */
export function byGrade(d: DashboardData): View {
  const rows = d.lines.grades;
  return {
    option: {
      grid: { ...GRID, top: 48 }, legend: LEGEND, tooltip: axisTip((i) => `Grade ${rows[i].grade}<br/>${share(rows[i])}`, true),
      xAxis: { type: 'category', data: rows.map((g) => g.grade) }, yAxis: { type: 'value', max: 100, interval: 25, axisLabel: PERCENT },
      series: split(rows.map((g) => g.pct), (i) => rows[i].grade >= 'D', ['Grades D to G', 'Grades A to C'], { position: 'top', formatter: round }),
    },
    table: { columns: ['Grade', 'Loans', 'Defaults', 'Default (%)', '95% CI'], rows: rows.map((g) => [g.grade, g.n, g.k, g.pct, ciRange(g.ci, 1)]) },
  };
}

const PURPOSES: Record<string, string> = { DEBTCONSOLIDATION: 'Refinancing', MEDICAL: 'Medical', HOMEIMPROVEMENT: 'Home improvement', PERSONAL: 'Personal', VENTURE: 'Business', EDUCATION: 'Education' };

/** Grades D to G by purpose: with a mortgage against owned outright. */
export function byPurpose(d: DashboardData): View {
  const rows = d.lines.purposes.map((p) => ({ ...p, name: PURPOSES[p.purpose] ?? p.purpose }));
  return {
    option: {
      grid: { ...GRID, top: 36, right: 44 }, legend: LEGEND, tooltip: axisTip((i) => `${rows[i].name}<br/>Mortgage: ${share(rows[i].mortgage)}<br/>Owned outright: ${share(rows[i].own)}<br/>Rent: ${share(rows[i].rent)}`, true),
      // Room for the label of a 100% bar on a phone; the axis still ends at 100%.
      xAxis: { type: 'value', max: 115, interval: 25, axisLabel: { ...PERCENT, showMaxLabel: false } }, yAxis: { type: 'category', inverse: true, data: rows.map((r) => r.name) },
      series: [bar('Home with a mortgage', SUBJECT, rows.map((r) => r.mortgage.pct), { position: 'right', formatter: round }), bar('Home owned outright', CONTEXT, rows.map((r) => r.own.pct), { position: 'right', formatter: round })],
    },
    table: {
      columns: ['Purpose', 'Mortgage, loans', 'Mortgage, default (%)', '95% CI, mortgage', 'Outright, loans', 'Outright, default (%)', '95% CI, outright', 'Rent, loans', 'Rent, default (%)'],
      rows: rows.map((r) => [r.name, r.mortgage.n, r.mortgage.pct, ciRange(r.mortgage.ci, 1), r.own.n, r.own.pct, ciRange(r.own.ci, 1), r.rent.n, r.rent.pct]),
    },
  };
}

const HOMES: Record<string, string> = { RENT: 'Rent', MORTGAGE: 'Mortgage', OWN: 'Own outright' };

/** Grades A to C with an income of $20,000 or more, by home: the group without a default in blue. */
export function byHome(d: DashboardData): View {
  const rows = d.lines.homes.map((h) => ({ ...h, name: HOMES[h.home] ?? h.home }));
  return {
    option: {
      grid: { ...GRID, top: 36, right: 44 }, legend: LEGEND, tooltip: axisTip((i) => `${rows[i].name}<br/>${share(rows[i])}`, true),
      xAxis: { type: 'value', max: 25, interval: 5, axisLabel: PERCENT }, yAxis: { type: 'category', inverse: true, data: rows.map((r) => r.name) },
      series: split(rows.map((r) => r.pct), (i) => rows[i].home === 'OWN', ['Own outright', 'Other homes'], { position: 'right', formatter: one }),
    },
    table: { columns: ['Home', 'Loans', 'Defaults', 'Default (%)', '95% CI'], rows: rows.map((r) => [r.name, r.n, r.k, r.pct, ciRange(r.ci, 1)]) },
  };
}

/** Loans in each of the six profiles; all of them defaulted. */
export function profiles(d: DashboardData): View {
  const rows = d.rules.profiles;
  return {
    option: {
      grid: { ...GRID, right: 52 }, tooltip: axisTip((i) => `${RULES[rows[i].id].long}<br/><b>${num(rows[i].defaults)}</b> of ${num(rows[i].loans)} loans defaulted<br/>${num(rows[i].new)} not in a profile above it`, true),
      xAxis: { type: 'value', max: 3000, interval: 1000, axisLabel: { formatter: (x: number) => num(x) } }, yAxis: { type: 'category', inverse: true, data: rows.map((r) => RULES[r.id].short) },
      series: [bar('Defaults', SUBJECT, rows.map((r) => r.defaults), { position: 'right', formatter: (p) => num(p.value) })],
    },
    table: { columns: ['Profile', 'Loans', 'Defaults', 'Not in a profile above', 'Amount lent ($)'], rows: rows.map((r) => [RULES[r.id].long, r.loans, r.defaults, r.new, r.amount]) },
  };
}

/** Defaults avoided against good borrowers refused: the model's best at each size, both ways to refuse loans, and the reader's own choice. */
export function frontier(d: DashboardData, own?: Tested): View {
  const { narrow, blunt, model } = d.rules;
  const top = 4000; // All rules together refuse 2,909 good borrowers.
  const curve = model.filter((m) => m.good_refused <= top);
  const dot = (name: string, color: string, x: number, y: number, position: string, size = 13) => ({
    name, type: 'scatter', symbol: 'circle', z: 6, itemStyle: { color }, data: [{ value: [x, y], symbolSize: size, label: { show: true, position, distance: 8, formatter: name, color: COLORS.body, fontSize: 11 } }],
  });
  const same = own && ((own.goodRefused === 0 && own.avoided === narrow.avoided) || (own.goodRefused === blunt.good_refused && own.avoided === blunt.avoided));
  const tip = (p: { seriesName: string; value: [number, number]; dataIndex: number }) => `${p.seriesName}${p.seriesName === 'Model' ? `: riskiest ${curve[p.dataIndex].top}% refused` : ''}<br/><b>${pc(p.value[1])}</b> of defaults avoided<br/>${num(p.value[0])} good borrowers refused`;
  return {
    option: {
      grid: { ...GRID, top: 40, bottom: 30, right: 28 }, legend: { ...LEGEND, data: ['Model', 'Six profiles', 'Two cut-offs', ...(own && !same ? ['Your rules'] : [])] }, tooltip: { trigger: 'item', formatter: tip },
      xAxis: { type: 'value', min: 0, max: top, interval: 1000, axisLabel: { formatter: (x: number) => num(x) }, name: 'Good borrowers refused', nameLocation: 'middle', nameGap: 28, nameTextStyle: { fontSize: 11 } },
      yAxis: { type: 'value', min: 0, max: 100, interval: 25, axisLabel: PERCENT },
      series: [
        { name: 'Model', type: 'line', symbol: 'circle', symbolSize: 5, itemStyle: { color: COLORS.muted }, lineStyle: { width: 2, color: COLORS.muted }, data: curve.map((m) => [m.good_refused, m.avoided_pct]) },
        dot('Two cut-offs', CONTEXT, blunt.good_refused, blunt.avoided_pct, 'bottom'),
        dot('Six profiles', SUBJECT, narrow.good_refused, narrow.avoided_pct, 'right'),
        ...(own && !same ? [dot('Your rules', COLORS.body, own.goodRefused, Math.round(own.avoidedPct * 10) / 10, own.goodRefused > top * 0.7 ? 'left' : 'right')] : []),
      ],
    },
    table: {
      columns: ['Rule', 'Loans refused', 'Defaults avoided (%)', 'Good borrowers refused'],
      rows: [['Six profiles', narrow.refused, narrow.avoided_pct, narrow.good_refused], ['Two cut-offs', blunt.refused, blunt.avoided_pct, blunt.good_refused], ...(own ? [['Your rules', own.refused, Math.round(own.avoidedPct * 10) / 10, own.goodRefused]] : []),
        ...model.slice(1).map((m) => [`Model, riskiest ${m.top}%`, m.refused, m.avoided_pct, m.good_refused])],
    },
  };
}

/** Interest needed to break even against interest paid. G is left out: nearly all of its loans failed. */
function price(d: DashboardData, when: 'before' | 'after', max: number, interval: number): View {
  const rows = d.price.grades.map((g) => ({ grade: g.grade, paid: when === 'before' ? g.rate : g.rate_after, need: when === 'before' ? g.need_before : g.need_after, need40: when === 'before' ? g.need_before_40 : g.need_after_40, def: g[when] }));
  const drawn = rows.filter((r) => r.grade !== 'G');
  return {
    option: {
      grid: { ...GRID, top: 48 }, legend: LEGEND, tooltip: axisTip((i) => `Grade ${drawn[i].grade}<br/>Needs <b>${pc(drawn[i].need)}</b><br/>Pays ${pc(drawn[i].paid)}<br/>Default: ${share(drawn[i].def)}`, true),
      xAxis: { type: 'category', data: drawn.map((r) => r.grade) }, yAxis: { type: 'value', max, interval, axisLabel: PERCENT },
      series: [bar('Interest needed', SUBJECT, drawn.map((r) => r.need), { position: 'top', formatter: round }), bar('Interest paid', CONTEXT, drawn.map((r) => r.paid), { position: 'top', formatter: round })],
    },
    table: { columns: ['Grade', 'Loans', 'Default (%)', '95% CI', 'Interest paid (%)', 'Needed if 60% is lost (%)', 'Needed if 40% is lost (%)'], rows: rows.map((r) => [r.grade, r.def.n, r.def.pct, ciRange(r.def.ci, 1), r.paid, r.need, r.need40]) },
  };
}
export const priceBefore = (d: DashboardData) => price(d, 'before', 150, 50);
export const priceAfter = (d: DashboardData) => price(d, 'after', 40, 10);

/** Good borrowers the two cut-offs refuse, next to how often the group defaults. */
export function refusedByHome(d: DashboardData): View {
  const rows = d.fairness.homes;
  return {
    option: {
      grid: { ...GRID, top: 36, right: 44 }, legend: LEGEND, tooltip: axisTip((i) => `${rows[i].name}<br/>Good borrowers refused: ${share(rows[i])}<br/>Default rate: ${share(rows[i].default)}`, true),
      xAxis: { type: 'value', max: 40, interval: 10, axisLabel: PERCENT }, yAxis: { type: 'category', inverse: true, data: rows.map((r) => r.name) },
      series: [bar('Good borrowers refused', SUBJECT, rows.map((r) => r.pct), { position: 'right', formatter: round }), bar('Default rate', CONTEXT, rows.map((r) => r.default.pct), { position: 'right', formatter: round })],
    },
    table: { columns: ['Home', 'Good borrowers', 'Refused', 'Refused (%)', '95% CI', 'Default rate (%)'], rows: rows.map((r) => [r.name, r.n, r.k, r.pct, ciRange(r.ci, 1), r.default.pct]) },
  };
}

/** Good borrowers the two cut-offs refuse, by income: two bands in blue. */
export function refusedByIncome(d: DashboardData): View {
  const rows = d.fairness.incomes;
  return {
    option: {
      grid: { ...GRID, top: 36, right: 44 }, legend: LEGEND, tooltip: axisTip((i) => `${rows[i].name}<br/>Good borrowers refused: ${share(rows[i])}<br/>Default rate: ${share(rows[i].default)}`, true),
      xAxis: { type: 'value', max: 20, interval: 5, axisLabel: PERCENT }, yAxis: { type: 'category', inverse: true, data: rows.map((r) => r.name) },
      series: split(rows.map((r) => r.pct), (i) => i === 1 || i === 2, ['$20,000 to $49,999', 'Other incomes'], { position: 'right', formatter: one }),
    },
    table: { columns: ['Income', 'Good borrowers', 'Refused', 'Refused (%)', '95% CI', 'Default rate (%)'], rows: rows.map((r) => [r.name, r.n, r.k, r.pct, ciRange(r.ci, 1), r.default.pct]) },
  };
}

/** Default within a grade, with and without a past default. */
export function pastDefault(d: DashboardData): View {
  const rows = d.fairness.past;
  return {
    option: {
      grid: { ...GRID, top: 36 }, legend: LEGEND,
      tooltip: { trigger: 'item', formatter: (p: P) => `Grade ${rows[p.dataIndex].grade}<br/>Past default: ${share(rows[p.dataIndex].yes)}<br/>None: ${share(rows[p.dataIndex].no)}` },
      xAxis: { type: 'category', data: rows.map((r) => r.grade) }, yAxis: { type: 'value', min: 0, max: 100, interval: 25, axisLabel: PERCENT },
      series: [
        intervalSeries(rows.map((r) => r.yes.ci), { name: 'Past default', values: rows.map((r) => r.yes.pct), color: SUBJECT, offset: 0.08 }),
        intervalSeries(rows.map((r) => r.no.ci), { name: 'No past default', values: rows.map((r) => r.no.pct), color: CONTEXT, offset: -0.08 }),
      ],
    },
    table: { columns: ['Grade', 'With a past default', 'Default (%)', '95% CI', 'Without', 'Default, without (%)', '95% CI, without'], rows: rows.map((r) => [r.grade, r.yes.n, r.yes.pct, ciRange(r.yes.ci, 1), r.no.n, r.no.pct, ciRange(r.no.ci, 1)]) },
  };
}

/** How far default differs between the groups of a column. */
export function columnSpread(d: DashboardData): View {
  const rows = d.columns.columns.map((c) => ({ ...c, spread: Math.round((c.high - c.low) * 10) / 10 })).sort((a, b) => b.spread - a.spread);
  return {
    option: {
      grid: { ...GRID, top: 36, right: 40 }, legend: LEGEND, tooltip: axisTip((i) => `${rows[i].name}<br/>Default from ${pc(rows[i].low)} to <b>${pc(rows[i].high)}</b>`, true),
      xAxis: { type: 'value', max: 60, interval: 20 }, yAxis: { type: 'category', inverse: true, data: rows.map((c) => c.name), axisLabel: { interval: 0 } },
      series: split(rows.map((c) => c.spread), (i) => rows[i].added, ['Added for the challenge', 'Original columns'], { position: 'right', formatter: (p) => p.value.toFixed(1) }),
    },
    table: { columns: ['Column', 'Lowest group (%)', 'Highest group (%)', 'Difference (points)', 'Link, 1 is chance', 'Added'], rows: rows.map((c) => [c.name, c.low, c.high, c.spread, c.ratio, c.added ? 'Yes' : 'No']) },
  };
}

/** Default by country, gender and employment: flat, because those columns are random. */
export function addedGroups(d: DashboardData): View {
  const rows = d.columns.groups.filter((g) => ['Country', 'Gender', 'Employment type'].includes(g.column));
  return {
    option: {
      grid: { ...GRID, right: 24 }, tooltip: { trigger: 'item', formatter: (p: P) => `${rows[p.dataIndex].value}<br/>${share(rows[p.dataIndex])}` },
      xAxis: { type: 'value', min: 0, max: 40, interval: 10, axisLabel: PERCENT }, yAxis: { type: 'category', inverse: true, data: rows.map((g) => g.value) },
      series: [intervalSeries(rows.map((g) => g.ci), { name: 'Default rate', values: rows.map((g) => g.pct), color: SUBJECT, horizontal: true })],
    },
    table: { columns: ['Group', 'Column', 'Loans', 'Default (%)', '95% CI'], rows: rows.map((g) => [g.value, g.column, g.n, g.pct, ciRange(g.ci, 1)]) },
  };
}
