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
const LEGEND = { top: 0, left: 0 };
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const PERCENT = { formatter: '{value}%' };

interface P { dataIndex: number }
const num = (x: number) => x.toLocaleString('en-GB');
const pc = (x: number) => `${x.toFixed(1)}%`;
const share = (s: Share) => `<b>${pc(s.pct)}</b> (95% CI ${ciRange(s.ci, 1)}), ${num(s.k)} of ${num(s.n)}`;
const monthName = (m: string) => `${MONTHS[Number(m.slice(5, 7)) - 1]} ${m.slice(0, 4)}`;
export const dayName = (d: string) => `${Number(d.slice(8))} ${monthName(d)}`;
const axisTip = (f: (i: number) => string, shadow = false) => ({ trigger: 'axis', ...(shadow ? { axisPointer: { type: 'shadow' } } : {}), formatter: (p: P | P[]) => f(Array.isArray(p) ? p[0].dataIndex : p.dataIndex) });
/**
 * Names each year once, at the first of its months, quarters or weeks. The others get a space, not an empty text:
 * ECharts measures only some of many labels, and empty ones made it leave no room under the plot.
 */
const yearAxis = (keys: string[]) => ({
  type: 'category', data: keys,
  axisLabel: { interval: 0, formatter: (v: string, i: number) => (i > 0 && keys[i - 1].slice(0, 4) !== v.slice(0, 4) ? v.slice(0, 4) : ' ') },
});
const line = (name: string, color: string, data: number[]) => ({ name, type: 'line', showSymbol: false, itemStyle: { color }, lineStyle: { width: 2.5, color }, data });
type Label = { position: string; formatter?: (p: { value: number }) => string };
const bar = (name: string, color: string, data: (number | null)[], label?: Label) => ({
  name, type: 'bar', barMaxWidth: 40, itemStyle: { color }, data, ...(label ? { label: { show: true, color: COLORS.body, fontSize: 11, ...label } } : {}),
});
const round = (p: { value: number }) => `${Math.round(p.value)}%`;
/** Two bar series over the same slots: a slot belongs to one of them. */
const split = (values: number[], subject: (i: number) => boolean, names: [string, string]) => [
  { ...bar(names[0], SUBJECT, values.map((v, i) => (subject(i) ? v : null))), barGap: '-100%' },
  { ...bar(names[1], CONTEXT, values.map((v, i) => (subject(i) ? null : v))), barGap: '-100%' },
];

/** Accounts and cards opened in someone's name, by quarter; whole quarters only. */
export function openedInTheirName(d: DashboardData): View {
  const quarters: { key: string; account: number; card: number }[] = [];
  for (const m of d.fraud.monthly) {
    const key = `${m.month.slice(0, 4)} Q${Math.ceil(Number(m.month.slice(5)) / 3)}`;
    const q = quarters.find((x) => x.key === key);
    if (q) { q.account += m.account; q.card += m.card; } else quarters.push({ key, account: m.account, card: m.card });
  }
  // The file starts in May 2017 and July 2023 is the last whole month: drop both part quarters.
  const rows = quarters.slice(1, -1).map((q) => ({ ...q, all: q.account + q.card }));
  return {
    option: {
      grid: { ...GRID, top: 40 }, legend: LEGEND,
      tooltip: axisTip((i) => `${rows[i].key}<br/><b>${rows[i].all}</b> complaints<br/>Bank accounts: ${rows[i].account}<br/>Cards: ${rows[i].card}`, true),
      xAxis: yearAxis(rows.map((q) => q.key)), yAxis: { type: 'value' },
      series: split(rows.map((q) => q.all), (i) => rows[i].key >= '2022', ['Since 2022', 'Before']),
    },
    table: { columns: ['Quarter', 'Bank accounts', 'Cards', 'Both'], rows: rows.map((q) => [q.key, q.account, q.card, q.all]) },
  };
}

/** Bank accounts against cards, by month. */
export function accountsAndCards(d: DashboardData): View {
  const rows = d.fraud.monthly.filter((m) => m.month >= '2020-07');
  return {
    option: {
      grid: { ...GRID, top: 40 }, legend: LEGEND,
      tooltip: axisTip((i) => `${monthName(rows[i].month)}<br/>Bank accounts: <b>${rows[i].account}</b><br/>Cards: <b>${rows[i].card}</b>`),
      xAxis: yearAxis(rows.map((m) => m.month)), yAxis: { type: 'value' },
      series: [line('Bank accounts', SUBJECT, rows.map((m) => m.account)), line('Cards', CONTEXT, rows.map((m) => m.card))],
    },
    table: { columns: ['Month', 'Bank accounts', 'Cards'], rows: rows.map((m) => [monthName(m.month), m.account, m.card]) },
  };
}

const STATES: Record<string, string> = {
  AZ: 'Arizona', CA: 'California', CO: 'Colorado', CT: 'Connecticut', FL: 'Florida', GA: 'Georgia', IL: 'Illinois', MA: 'Massachusetts', MD: 'Maryland', MI: 'Michigan',
  NC: 'North Carolina', NJ: 'New Jersey', NY: 'New York', OH: 'Ohio', PA: 'Pennsylvania', SC: 'South Carolina', TN: 'Tennessee', TX: 'Texas', VA: 'Virginia', WA: 'Washington',
};

/** States' share of the bank-account cases next to their share of the bank's other complaints. */
export function byState(d: DashboardData): View {
  const all = d.fraud.states.filter((s) => s.kind === 'account').sort((a, b) => b.pct - a.pct);
  const rows = all.slice(0, 8);
  const name = (s: { state: string }) => STATES[s.state] ?? s.state;
  return {
    option: {
      grid: { ...GRID, top: 36, right: 36 }, legend: LEGEND,
      tooltip: axisTip((i) => `${name(rows[i])}<br/><b>${pc(rows[i].pct)}</b> of the bank-account cases (${rows[i].n})<br/>${pc(rows[i].other_pct)} of other complaints<br/>${rows[i].times} times its usual share (95% CI ${ciRange(rows[i].ci, 1)})`, true),
      xAxis: { type: 'value', axisLabel: PERCENT }, yAxis: { type: 'category', inverse: true, data: rows.map(name) },
      series: [bar('Of these cases', SUBJECT, rows.map((s) => s.pct), { position: 'right', formatter: round }), bar('Of other complaints', CONTEXT, rows.map((s) => s.other_pct))],
    },
    table: { columns: ['State', 'Cases', 'Of these cases (%)', 'Of other complaints (%)', 'Times its usual share', '95% CI'], rows: all.map((s) => [name(s), s.n, s.pct, s.other_pct, s.times, ciRange(s.ci, 1)]) },
  };
}

/** How the bank closed these cases, against everything else. */
export function answers(d: DashboardData): View {
  const a = d.fraud.answers;
  const rows = [{ name: 'Bank accounts', ...a.account }, { name: 'Cards', ...a.card }, { name: 'All other', ...a.other }];
  return {
    option: {
      grid: { ...GRID, top: 36, right: 36 }, legend: LEGEND,
      tooltip: axisTip((i) => `${rows[i].name}<br/>Corrected: ${share(rows[i].fixed)}<br/>Money back: ${share(rows[i].money)}`, true),
      xAxis: { type: 'value', max: 80, interval: 20, axisLabel: PERCENT }, yAxis: { type: 'category', inverse: true, data: rows.map((r) => r.name) },
      series: [bar('Corrected, no money', SUBJECT, rows.map((r) => r.fixed.pct), { position: 'right', formatter: round }), bar('Money back', CONTEXT, rows.map((r) => r.money.pct), { position: 'right', formatter: round })],
    },
    table: { columns: ['Complaints', 'Answered', 'Corrected (%)', '95% CI', 'Money back (%)', '95% CI, money', 'Explanation only (%)'], rows: rows.map((r) => [r.name, r.fixed.n, r.fixed.pct, ciRange(r.fixed.ci, 1), r.money.pct, ciRange(r.money.ci, 1), r.none.pct]) },
  };
}

/** Dots with a text at some points of a line. The label belongs to the point, so phones keep it (lib/compact.ts). */
const marked = (s: ReturnType<typeof line>, points: { at: number; text: string; position: string }[]) => ({
  ...s, showSymbol: true, showAllSymbol: true, symbol: 'circle', symbolSize: 0,
  data: s.data.map((value, i) => {
    const p = points.find((x) => x.at === i);
    return p ? { value, symbolSize: 9, label: { show: true, position: p.position, distance: 8, color: COLORS.body, fontSize: 11, formatter: p.text } } : value;
  }),
});

/** Late answers by week, with the level at which an alarm would ring. */
export function lateByWeek(d: DashboardData): View {
  const rows = d.late.weekly;
  return {
    option: {
      grid: { ...GRID, top: 40 }, legend: LEGEND,
      tooltip: axisTip((i) => `Week of ${dayName(rows[i].week)}<br/><b>${pc(rows[i].pct)}</b> late, ${rows[i].k} of ${rows[i].n}<br/>Alarm above ${pc(rows[i].limit)}${rows[i].alarm ? ': rings' : ''}`),
      xAxis: yearAxis(rows.map((w) => w.week)), yAxis: { type: 'value', max: 60, interval: 20, axisLabel: PERCENT },
      series: [marked(line('Late answers', SUBJECT, rows.map((w) => w.pct)), [
        { at: rows.findIndex((w) => w.week === d.late.first_alarm.week), text: `Alarm, ${dayName(d.late.first_alarm.week).slice(0, -5)}`, position: 'left' },
        { at: rows.findIndex((w) => w.week === d.late.peak_week.week), text: `Peak, ${dayName(d.late.peak_week.week).slice(0, -5)}`, position: 'right' },
      ]), { ...line('Alarm level', CONTEXT, rows.map((w) => w.limit)), lineStyle: { width: 1.5, color: CONTEXT, type: 'dashed' } }],
    },
    table: { columns: ['Week of', 'Answers', 'Late', 'Late (%)', 'Alarm level (%)', 'Alarm'], rows: rows.map((w) => [dayName(w.week), w.n, w.k, w.pct, w.limit, w.alarm ? 'Yes' : 'No']) },
  };
}

const PRODUCTS: Record<string, string> = {
  'Debt collection': 'Debt collection', 'Credit reporting, credit repair services, or other personal consumer reports': 'Credit reports', 'Credit card or prepaid card': 'Cards',
  'Money transfer, virtual currency, or money service': 'Money transfers', 'Checking or savings account': 'Bank accounts', Mortgage: 'Mortgages',
};

/** Late answers by product in the two waves. */
export function lateByProduct(d: DashboardData): View {
  const rows = d.late.products.map((p) => ({ ...p, name: PRODUCTS[p.product] ?? p.product }));
  return {
    option: {
      grid: { ...GRID, top: 36, right: 36 }, legend: LEGEND,
      tooltip: axisTip((i) => `${rows[i].name}<br/>First wave: ${share(rows[i].first)}<br/>Second wave: ${share(rows[i].second)}<br/>Before 2021: ${share(rows[i].before)}`, true),
      xAxis: { type: 'value', max: 50, interval: 10, axisLabel: PERCENT }, yAxis: { type: 'category', inverse: true, data: rows.map((r) => r.name) },
      series: [bar('June to October 2021', SUBJECT, rows.map((r) => r.first.pct), { position: 'right', formatter: round }), bar('January to March 2023', CONTEXT, rows.map((r) => r.second.pct), { position: 'right', formatter: round })],
    },
    table: { columns: ['Product', 'June to October 2021 (%)', '95% CI, 2021', 'January to March 2023 (%)', '95% CI, 2023', 'Before 2021 (%)'], rows: rows.map((r) => [r.name, r.first.pct, ciRange(r.first.ci, 1), r.second.pct, ciRange(r.second.ci, 1), r.before.pct]) },
  };
}

/** Late answers by month over the whole file. */
export function lateByMonth(d: DashboardData): View {
  const rows = d.late.monthly;
  return {
    option: {
      grid: GRID, tooltip: axisTip((i) => `${monthName(rows[i].month)}<br/>${share(rows[i])}`), xAxis: yearAxis(rows.map((m) => m.month)), yAxis: { type: 'value', max: 50, interval: 10, axisLabel: PERCENT },
      series: [line('Late answers', SUBJECT, rows.map((m) => m.pct))],
    },
    table: { columns: ['Month', 'Answers', 'Late', 'Late (%)', '95% CI'], rows: rows.map((m) => [monthName(m.month), m.n, m.k, m.pct, ciRange(m.ci, 1)]) },
  };
}

const ISSUES: Record<string, string> = {
  'Fees or interest': 'Card fees, interest', 'Problem caused by your funds being low': 'Low funds', 'Problem with a purchase shown on your statement': 'Card purchase',
  'Problem with a lender or other company charging your account': 'Charged by others', 'Problem when making payments': 'Card payments', 'Problem with a purchase or transfer': 'Prepaid purchase',
  'Managing an account': 'Using an account', 'Closing an account': 'Closing an account', 'Other features, terms, or problems': 'Other card terms', 'Fraud or scam': 'Fraud or scam',
  'Trouble during payment process': 'Paying a mortgage', 'Closing your account': 'Closing a card', 'Opening an account': 'Opening an account',
  "Problem with a credit reporting company's investigation into an existing problem": 'Credit report check', 'Incorrect information on your report': 'Wrong credit report', 'Attempts to collect debt not owed': 'Debt not owed',
  'Getting a credit card': 'Getting a credit card', 'Struggling to pay mortgage': 'Struggling with a mortgage', 'Improper use of your report': 'Misused credit report',
};
const FEES = ['Fees or interest', 'Problem caused by your funds being low'];

/** Complaints closed with money back, by subject: the two about fees in blue. The table has every large subject. */
export function moneyBack(d: DashboardData): View {
  const all = d.volume.relief.issues;
  const rows = all.slice(0, 10);
  const name = (x: { issue: string }) => ISSUES[x.issue] ?? x.issue;
  const [fees, rest] = split(rows.map((x) => x.money.pct), (i) => FEES.includes(rows[i].issue), ['Fees', 'Other subjects']);
  const label = { show: true, position: 'right', color: COLORS.body, fontSize: 11, formatter: round };
  return {
    option: {
      grid: { ...GRID, top: 36, right: 36 }, legend: LEGEND, tooltip: axisTip((i) => `${name(rows[i])}<br/>${share(rows[i].money)}`, true),
      xAxis: { type: 'value', max: 60, interval: 20, axisLabel: PERCENT }, yAxis: { type: 'category', inverse: true, data: rows.map(name) },
      series: [{ ...fees, label }, { ...rest, label }],
    },
    table: { columns: ['Subject', 'Answered', 'Money back (%)', '95% CI', 'Corrected, no money (%)'], rows: all.map((x) => [name(x), x.money.n, x.money.pct, ciRange(x.money.ci, 1), x.fixed.pct]) },
  };
}

/** Money back for low funds against all complaints, by year. */
export function lowFunds(d: DashboardData): View {
  const { low_funds: low, years } = d.volume.relief;
  return {
    option: {
      grid: { ...GRID, top: 36 }, legend: LEGEND,
      tooltip: { trigger: 'item', formatter: (p: P) => `${low[p.dataIndex].year}<br/>Low funds: ${share(low[p.dataIndex])}<br/>All complaints: ${share(years[p.dataIndex])}` },
      xAxis: { type: 'category', data: low.map((y) => String(y.year)), axisLabel: { interval: 0 } }, yAxis: { type: 'value', min: 0, max: 80, interval: 20, axisLabel: PERCENT },
      series: [
        intervalSeries(low.map((y) => y.ci), { name: 'Low funds', values: low.map((y) => y.pct), color: SUBJECT, offset: 0.1 }),
        intervalSeries(years.map((y) => y.ci), { name: 'All complaints', values: years.map((y) => y.pct), color: CONTEXT, offset: -0.1 }),
      ],
    },
    table: { columns: ['Year', 'Low funds, answered', 'Low funds, money back (%)', '95% CI', 'All, money back (%)', '95% CI, all'], rows: low.map((y, i) => [String(y.year), y.n, y.pct, ciRange(y.ci, 1), years[i].pct, ciRange(years[i].ci, 1)]) },
  };
}

const signed = (x: number) => `${x < 0 ? '−' : '+'}${num(Math.abs(x))}`;

/** How many more or fewer complaints each subject had in 2022 than in 2018: the two that grew most in blue. */
export function growth(d: DashboardData): View {
  const rows = d.volume.growth.map((g) => ({ ...g, more: g.y2022 - g.y2018 }));
  const [top, rest] = split(rows.map((g) => g.more), (i) => i < 2, ['Grew most', 'Other subjects']);
  const text = (s: typeof top) => ({
    ...s, data: s.data.map((value) => (value === null ? null : { value, label: { show: true, position: value < 0 ? 'left' : 'right', color: COLORS.body, fontSize: 11, formatter: signed(value) } })),
  });
  return {
    option: {
      grid: { ...GRID, top: 36, right: 24 }, legend: LEGEND,
      tooltip: axisTip((i) => `${rows[i].group}<br/><b>${signed(rows[i].more)}</b> complaints<br/>2018: ${num(rows[i].y2018)}<br/>2022: ${num(rows[i].y2022)}`, true),
      xAxis: { type: 'value', min: -1000, max: 2000, interval: 1000, axisLabel: { formatter: (x: number) => (x === 0 ? '0' : signed(x)) } },
      yAxis: { type: 'category', inverse: true, data: rows.map((g) => g.group), axisLine: { onZero: false } },
      series: [text(top), text(rest)],
    },
    table: { columns: ['Subject', '2018', '2022', 'Difference'], rows: rows.map((g) => [g.group, g.y2018, g.y2022, g.more]) },
  };
}

/** Government benefit cards by month. */
export function benefitCards(d: DashboardData): View {
  const rows = d.volume.benefit.monthly.filter((m) => m.month >= '2019-07');
  return {
    option: {
      grid: GRID, tooltip: axisTip((i) => `${monthName(rows[i].month)}<br/><b>${rows[i].n}</b> about benefit cards<br/>${pc((rows[i].n / rows[i].all) * 100)} of all ${num(rows[i].all)}`, true),
      xAxis: yearAxis(rows.map((m) => m.month)), yAxis: { type: 'value' }, series: [bar('Benefit cards', SUBJECT, rows.map((m) => m.n))],
    },
    table: { columns: ['Month', 'Benefit cards', 'All complaints', 'Share (%)'], rows: rows.map((m) => [monthName(m.month), m.n, m.all, Math.round((m.n / m.all) * 1000) / 10]) },
  };
}

/** Complaints a day around the regulator's order of 11 July 2023. */
export function afterOrder(d: DashboardData): View {
  const rows = d.volume.order.daily;
  return {
    option: {
      grid: { ...GRID, top: 36 }, legend: LEGEND, tooltip: axisTip((i) => `${dayName(rows[i].day)}<br/><b>${rows[i].n}</b> complaints`, true),
      xAxis: { type: 'category', data: rows.map((r) => r.day), axisLabel: { interval: 0, formatter: (v: string) => (['06-13', '06-27', '07-11', '07-25'].includes(v.slice(5)) ? dayName(v).slice(0, -5) : ' ') } }, yAxis: { type: 'value' },
      series: split(rows.map((r) => r.n), (i) => rows[i].day >= '2023-07-11', ['From the day of the order', 'Four weeks before']),
    },
    table: { columns: ['Day', 'Complaints'], rows: rows.map((r) => [dayName(r.day), r.n]) },
  };
}

/** How many complaints each of the 1,081 companies got, against a lottery. */
export function lottery(d: DashboardData): View {
  const rows = d.source.companies;
  return {
    option: {
      grid: { ...GRID, top: 36, bottom: 30 }, legend: LEGEND,
      tooltip: axisTip((i) => `${rows[i].complaints} complaints<br/><b>${rows[i].companies}</b> companies<br/>By lottery: ${rows[i].chance}`, true),
      xAxis: { type: 'category', data: rows.map((r) => String(r.complaints)), axisLabel: { interval: 9 }, name: 'Complaints for one company', nameLocation: 'middle', nameGap: 26, nameTextStyle: { fontSize: 11 } }, yAxis: { type: 'value' },
      series: [bar('Companies in the file', SUBJECT, rows.map((r) => r.companies)), { ...line('Expected by lottery', CONTEXT, rows.map((r) => r.chance)), smooth: true }],
    },
    table: { columns: ['Complaints', 'Companies', 'Expected by lottery'], rows: rows.map((r) => [String(r.complaints), r.companies, r.chance]) },
  };
}

/** How strongly pairs of columns go together: invented columns with nothing, real ones with each other. */
export function links(d: DashboardData): View {
  const rows = [...d.source.tests].sort((a, b) => b.ratio - a.ratio);
  const label = { show: true, position: 'right', color: COLORS.body, fontSize: 11, formatter: (p: { value: number }) => (p.value < 10 ? p.value.toFixed(1) : String(Math.round(p.value))) };
  const [fake, real] = split(rows.map((t) => t.ratio), (i) => rows[i].invented, ['With an invented column', 'Between real columns']);
  return {
    option: {
      grid: { ...GRID, top: 36, right: 40 }, legend: LEGEND, tooltip: axisTip((i) => `${rows[i].name}<br/><b>${rows[i].ratio}</b>, where about 1 means no link`, true),
      xAxis: { type: 'value', max: 200, interval: 50 }, yAxis: { type: 'category', inverse: true, data: rows.map((t) => t.name) },
      series: [{ ...fake, label }, { ...real, label }],
    },
    table: { columns: ['Pair of columns', 'Link, 1 is chance', 'Invented column'], rows: rows.map((t) => [t.name, t.ratio, t.invented ? 'Yes' : 'No']) },
  };
}
