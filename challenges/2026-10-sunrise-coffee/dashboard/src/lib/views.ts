// Pure functions: dashboard data in, chart option and the same numbers as a table out.
// Every chart card can show its table instead of the chart ("Table" switch).
import type { EChartsCoreOption } from '../charts/echarts';
import { COLORS } from '../charts/echarts';
import { callout, intervalSeries, twoPanels, withCi } from './panels';
import type { DashboardData, Store } from './types';
import type { Site } from './site';
import type { StoreMark } from './linked';
import { parts } from './store';

export type Cell = string | number | null;
export interface Table {
  columns: string[];
  rows: Cell[][];
}
export interface View {
  option: EChartsCoreOption;
  table: Table;
  /** For charts of stores: where each one is drawn. The table's first column then names the store. */
  marks?: StoreMark[];
}

// One meaning per colour (ADR 0010). Red and green are COLORS.bad and COLORS.accent, only where the finding judges.
/** What the chart's title is about. */
const SUBJECT = COLORS.blue;
/** Everything it is compared with. */
const CONTEXT = COLORS.slate;

const GRID = { left: 8, right: 36, top: 36, bottom: 8, containLabel: true };
/** "£1,784", "−£2,104" */
export const gbp = (x: number, digits = 0) =>
  `${x < 0 ? '−' : ''}£${Math.abs(x).toLocaleString('en-GB', { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
/** "£62k", for axes. */
const k = (x: number) => (x === 0 ? '£0' : Math.abs(x) >= 1e6 ? `${x < 0 ? '−' : ''}£${(Math.abs(x) / 1e6).toFixed(1)}m` : `${x < 0 ? '−' : ''}£${Math.round(Math.abs(x) / 1000)}k`);
const pct = (x: number, d = 1) => `${x < 0 ? '−' : ''}${Math.abs(x).toFixed(d)}%`;
export const label = (name: string) => name.replace(/-/g, ' ');
const moneyAxis = (extra: Record<string, unknown> = {}) => ({ type: 'value', axisLabel: { formatter: k }, ...extra });
const pctAxis = (extra: Record<string, unknown> = {}) => ({ type: 'value', axisLabel: { formatter: '{value}%' }, ...extra });
const valueLabel = (f: (v: number) => string, position = 'top') => ({ show: true, position, color: COLORS.muted, fontSize: 10, formatter: (x: { value: number }) => f(x.value) });
type P = { dataIndex: number };
/** A tooltip written from the row under the pointer; whiskers have no useful value of their own. */
const rowTip = <T,>(rows: T[], text: (x: T) => string) => ({ trigger: 'axis', axisPointer: { type: 'shadow' }, formatter: (ps: P[]) => text(rows[ps[0].dataIndex]) });
const dotTip = <T,>(rows: T[], text: (x: T) => string) => ({ trigger: 'item', formatter: (p: P & { seriesType: string }) => (p.seriesType === 'scatter' ? text(rows[p.dataIndex]) : '') });
/** A straight reference line between two points, without a tooltip. */
const refLine = (name: string, points: [number, number][], color: string = COLORS.muted) => ({
  type: 'line', name, silent: true, showSymbol: false, data: points, lineStyle: { type: 'dashed', width: 1.5, color }, itemStyle: { color }, tooltip: { show: false },
});

/** Dots that stand for stores: the one pointed at, here or in another chart, keeps its colour and gets its name. */
const storeDots = (names: string[]) => ({
  type: 'scatter',
  emphasis: { focus: 'self', scale: 1.6, label: { show: true, position: 'top', color: COLORS.body, fontSize: 11, textBorderColor: COLORS.surface, textBorderWidth: 3, formatter: (p: P) => names[p.dataIndex] } },
  blur: { itemStyle: { opacity: 0.25 }, label: { opacity: 0.25 } },
});
const marksOf = (names: string[], seriesIndex: number | ((i: number) => number) = 0): StoreMark[] =>
  names.map((store, dataIndex) => ({ store, dataIndex, seriesIndex: typeof seriesIndex === 'number' ? seriesIndex : seriesIndex(dataIndex) }));

interface RowApi { value: (i: number) => number; coord: (p: number[]) => number[]; size: (p: number[]) => number[] }
interface Drawn { type: string; children: Record<string, unknown>[] }
/** Makes the whole row of a horizontal interval respond to the pointer, not only its thin line. */
function wholeRow(series: Record<string, unknown>): Record<string, unknown> {
  const draw = series.renderItem as (p: unknown, api: RowApi) => Drawn | null;
  return {
    ...series,
    renderItem: (p: { coordSys: { x: number; width: number } }, api: RowApi) => {
      const g = draw(p, api);
      if (!g) return null;
      const h = api.size([0, 1])[1];
      const y = api.coord([0, api.value(0)])[1] - h / 2;
      const row = { type: 'rect', shape: { x: p.coordSys.x, y, width: p.coordSys.width, height: h }, style: { fill: 'rgba(255,255,255,0)' }, emphasis: { style: { fill: 'rgba(255,255,255,0.1)' } } };
      return { ...g, focus: 'self', children: [row, ...g.children] };
    },
  };
}

// ---- Stores ----

const isLondon = (s: { region: string }) => s.region === 'London';

/** Four groups of 15 stores by rent plus staffing: sales on top, profit below. */
export function costGroups(d: DashboardData): View {
  const q = d.stores.quarters;
  const colors = [COLORS.accent, CONTEXT, CONTEXT, COLORS.bad];
  return {
    option: {
      tooltip: rowTip(q, (x) => `<b>${x.group}</b>, ${x.stores} stores<br/>Sales ${gbp(x.revenue)}<br/>Rent and staffing ${gbp(x.fixed)}<br/>Profit ${gbp(x.profit)}, margin ${pct(x.margin)}`),
      ...twoPanels(q.map((x) => x.group),
        { name: 'Sales per store and month', yAxis: { min: 0, max: 80000, interval: 20000, axisLabel: { formatter: k } }, series: [{ name: 'Sales', type: 'bar', barWidth: '45%', itemStyle: { color: CONTEXT }, data: q.map((x) => x.revenue), label: valueLabel((v) => gbp(v)) }] },
        { name: 'Net profit per store and month', yAxis: { min: 0, max: 20000, axisLabel: { formatter: k } }, series: [{ name: 'Profit', type: 'bar', barWidth: '45%', data: q.map((x, i) => ({ value: x.profit, itemStyle: { color: colors[i] } })), label: valueLabel((v) => gbp(v)) }] }),
    },
    table: {
      columns: ['Stores by rent plus staffing', 'Stores', 'Rent and staffing (£)', 'Sales (£)', 'Net profit (£)', 'Margin % (95% CI)', 'Months with a loss %'],
      rows: q.map((x) => [x.group, x.stores, x.fixed, x.revenue, x.profit, withCi(x.margin, x.ci, 1), x.loss_months_pct]),
    },
  };
}

/** Average monthly profit of every store with its 95% interval. */
export function storeProfits(d: DashboardData): View {
  const s = d.stores.stores; // lowest first: the category axis draws from the bottom
  const rows = [...s].reverse();
  const names = rows.map((x) => x.store);
  const review = (x: Store) => d.stores.review.includes(x.store);
  const group = (name: string, keep: (x: Store) => boolean, c: string) => {
    const on = rows.map(keep);
    return wholeRow(intervalSeries(rows.map((x, i) => (on[i] ? x.ci : null)), { name, values: rows.map((x, i) => (on[i] ? x.profit : null)), horizontal: true, color: c }));
  };
  return {
    option: {
      grid: { ...GRID, top: 32, bottom: 28 }, legend: { top: 0, left: 0 },
      tooltip: rowTip(rows, (x) => `<b>${x.store}</b>, ${label(x.region)}<br/>Profit ${gbp(x.profit)} a month (${gbp(x.ci[0])} to ${gbp(x.ci[1])})<br/>Rent ${gbp(x.rent)}, staffing ${gbp(x.staffing)}<br/>Months with a loss: ${x.loss_months} of 24`),
      xAxis: moneyAxis({ name: 'net profit a month', nameLocation: 'middle', nameGap: 24 }),
      yAxis: { type: 'category', data: names, triggerEvent: true, axisLabel: { fontSize: 10, interval: 0 } },
      series: [
        group('Interval includes zero', review, COLORS.bad),
        group('Other stores', (x) => !review(x), CONTEXT),
        // Carries the zero line.
        { type: 'bar', data: rows.map(() => 0), silent: true, markLine: { silent: true, symbol: 'none', label: { show: false }, lineStyle: { color: COLORS.muted, type: 'solid', width: 1 }, data: [{ xAxis: 0 }] } },
      ],
    },
    marks: marksOf(names, (i) => (review(rows[i]) ? 0 : 1)),
    table: {
      columns: ['Store', 'Region', 'Format', 'State', 'Net profit a month (£, 95% CI)', 'Margin %', 'Sales (£)', 'Rent (£)', 'Staffing (£)', 'Months with a loss'],
      rows: s.map((x) => [x.store, label(x.region), label(x.format), label(x.state), withCi(x.profit, x.ci, 0), x.margin, x.revenue, x.rent, x.staffing, x.loss_months]),
    },
  };
}

/** Rent plus staffing against profit, one dot a store. */
export function costProfit(d: DashboardData): View {
  const s = d.stores.stores;
  const f = d.stores.drivers;
  const xs = s.map((x) => x.rent + x.staffing);
  const [lo, hi] = [Math.min(...xs), Math.max(...xs)];
  const at = (x: number): [number, number] => [x, f.fixed_intercept + f.fixed_slope * x];
  const marked = ['South London Corner', 'Coventry Roastery'];
  return {
    option: {
      grid: { ...GRID, top: 28, bottom: 28 },
      tooltip: dotTip(s, (x) => `<b>${x.store}</b>, ${label(x.region)}<br/>Rent and staffing ${gbp(x.rent + x.staffing)}<br/>Profit ${gbp(x.profit)} a month`),
      xAxis: moneyAxis({ scale: true, name: 'rent plus staffing a month', nameLocation: 'middle', nameGap: 24 }),
      yAxis: moneyAxis({ name: 'net profit a month', nameTextStyle: { align: 'left' } }),
      series: [
        {
          ...storeDots(s.map((x) => x.store)), symbolSize: 9,
          data: s.map((x) => ({
            value: [x.rent + x.staffing, x.profit], itemStyle: { color: d.stores.review.includes(x.store) ? COLORS.bad : CONTEXT, opacity: 0.85 },
            // Only on the marked ones: a label switched off here would also stay off when the store is pointed at.
            ...(marked.includes(x.store) && { label: { show: true, formatter: x.store, position: x.store.startsWith('South') ? 'left' : 'right', color: COLORS.body, fontSize: 11 } }),
          })),
        },
        refLine('Trend', [at(lo), at(hi)]),
      ],
    },
    marks: marksOf(s.map((x) => x.store)),
    table: { columns: ['Store', 'Region', 'Rent and staffing (£)', 'Net profit a month (£)', 'Sales (£)'], rows: s.map((x) => [x.store, label(x.region), x.rent + x.staffing, x.profit, x.revenue]) },
  };
}

/** Each store's average monthly sales in 2023 against 2024: a good year does not predict the next. */
export function salesRepeat(d: DashboardData): View {
  const s = d.stores.stores;
  const range = { min: 40000, max: 80000, interval: 10000 };
  return {
    option: {
      grid: { ...GRID, top: 28, bottom: 28 },
      tooltip: dotTip(s, (x) => `<b>${x.store}</b><br/>2023 ${gbp(x.revenue_2023)}, 2024 ${gbp(x.revenue_2024)} a month`),
      xAxis: moneyAxis({ ...range, name: 'sales a month, 2023', nameLocation: 'middle', nameGap: 24 }),
      yAxis: moneyAxis({ ...range, name: 'sales a month, 2024', nameTextStyle: { align: 'left' } }),
      series: [
        { ...storeDots(s.map((x) => x.store)), symbolSize: 9, itemStyle: { color: SUBJECT, opacity: 0.8 }, data: s.map((x) => [x.revenue_2023, x.revenue_2024]) },
        refLine('Same in both years', [[range.min, range.min], [range.max, range.max]]),
      ],
    },
    marks: marksOf(s.map((x) => x.store)),
    table: { columns: ['Store', 'Sales a month, 2023 (£)', 'Sales a month, 2024 (£)'], rows: s.map((x) => [x.store, x.revenue_2023, x.revenue_2024]) },
  };
}

/** Margin of each region with its interval. */
export function regionMargins(d: DashboardData): View {
  const r = d.stores.regions;
  const rows = [...r].reverse();
  return {
    option: {
      grid: { ...GRID, top: 8, bottom: 28 },
      tooltip: rowTip(rows, (x) => `<b>${label(x.region)}</b>, ${x.stores} stores<br/>Margin ${pct(x.margin)} (${pct(x.ci[0])} to ${pct(x.ci[1])})<br/>Sales ${gbp(x.revenue)}<br/>Rent ${gbp(x.rent)}, staffing ${gbp(x.staffing)}`),
      xAxis: pctAxis({ min: 0, name: 'net profit margin', nameLocation: 'middle', nameGap: 24 }),
      yAxis: { type: 'category', data: rows.map((x) => `${label(x.region)} (${x.stores})`), axisLabel: { interval: 0 } },
      series: [
        { type: 'bar', barWidth: '60%', data: rows.map((x) => ({ value: x.margin, itemStyle: { color: isLondon(x) ? SUBJECT : CONTEXT } })) },
        intervalSeries(rows.map((x) => x.ci), { horizontal: true, color: COLORS.body }),
      ],
    },
    table: {
      columns: ['Region', 'Stores', 'Margin % (95% CI)', 'Net profit (£)', 'Sales (£)', 'Rent (£)', 'Staffing (£)', 'Loss-making or worse, % of months'],
      rows: r.map((x) => [label(x.region), x.stores, withCi(x.margin, x.ci, 1), x.profit, x.revenue, x.rent, x.staffing, (x.loss / x.months) * 100]),
    },
  };
}

/** Rent against sales, one dot a store. */
export function rentSales(d: DashboardData): View {
  const s = d.stores.stores;
  return {
    option: {
      grid: { ...GRID, top: 28, bottom: 28 },
      tooltip: dotTip(s, (x) => `<b>${x.store}</b>, ${label(x.region)}<br/>Rent ${gbp(x.rent)}, sales ${gbp(x.revenue)} a month`),
      xAxis: moneyAxis({ min: 0, max: 16000, interval: 4000, name: 'rent a month', nameLocation: 'middle', nameGap: 24 }),
      yAxis: moneyAxis({ min: 40000, max: 80000, name: 'sales a month', nameTextStyle: { align: 'left' } }),
      series: [
        { ...storeDots(s.map((x) => x.store)), symbolSize: 9, data: s.map((x) => ({ value: [x.rent, x.revenue], itemStyle: { color: isLondon(x) ? SUBJECT : CONTEXT, opacity: 0.85 } })) },
        refLine('Estate average', [[0, d.stores.estate.revenue], [16000, d.stores.estate.revenue]]),
      ],
    },
    marks: marksOf(s.map((x) => x.store)),
    table: { columns: ['Store', 'Region', 'Rent (£)', 'Sales (£)'], rows: [...s].sort((a, b) => b.rent - a.rent).map((x) => [x.store, label(x.region), x.rent, x.revenue]) },
  };
}

/** The five largest rises and falls in monthly profit from 2023 to 2024. */
export function yearChange(d: DashboardData): View {
  const all = [...d.stores.stores].sort((a, b) => a.change - b.change);
  const rows = [...all.slice(0, 5), ...all.slice(-5)];
  const clear = (x: Store) => d.stores.year_change.clear.includes(x.store);
  return {
    option: {
      grid: { ...GRID, top: 8, bottom: 28 },
      tooltip: rowTip(rows, (x) => `<b>${x.store}</b><br/>${gbp(x.change)} a month (${gbp(x.change_ci[0])} to ${gbp(x.change_ci[1])})`),
      xAxis: moneyAxis({ name: 'change in net profit a month', nameLocation: 'middle', nameGap: 24 }),
      yAxis: { type: 'category', data: rows.map((x) => x.store), triggerEvent: true, axisLabel: { interval: 0 } },
      series: [
        { type: 'bar', barWidth: '55%', emphasis: { focus: 'self' }, data: rows.map((x) => ({ value: x.change, itemStyle: { color: !clear(x) ? CONTEXT : x.change < 0 ? COLORS.bad : COLORS.accent } })) },
        intervalSeries(rows.map((x) => x.change_ci), { horizontal: true, color: COLORS.body }),
      ],
    },
    marks: marksOf(rows.map((x) => x.store)),
    table: { columns: ['Store', 'Region', 'Change in net profit a month (£, 95% CI)'], rows: [...all].reverse().map((x) => [x.store, label(x.region), withCi(x.change, x.change_ci, 0)]) },
  };
}

/** Store-months by profitability status, from the dictionary's thresholds. */
export function statusMonths(d: DashboardData): View {
  const s = d.stores.status_months;
  const total = d.stores.labels.rows;
  const colors = [CONTEXT, CONTEXT, CONTEXT, COLORS.bad, COLORS.bad];
  return {
    option: {
      grid: GRID, tooltip: rowTip(s, (x) => `<b>${label(x.status)}</b><br/>${x.months} store-months, ${pct((x.months / total) * 100)}`),
      xAxis: { type: 'category', data: s.map((x) => label(x.status).replace(' ', '\n')) },
      yAxis: { type: 'value', name: 'store-months', nameTextStyle: { align: 'left' } },
      series: [{ type: 'bar', barWidth: '55%', data: s.map((x, i) => ({ value: x.months, itemStyle: { color: colors[i] } })), label: valueLabel((v) => String(v)) }],
    },
    table: { columns: ['Status', 'Store-months', 'Share %'], rows: s.map((x) => [label(x.status), x.months, (x.months / total) * 100]) },
  };
}

// ---- One store ----

const signed = (x: number) => (Math.round(x) > 0 ? `+${gbp(x)}` : gbp(x));

/** What sales, rent and staffing add to a store's profit against the average store, and the sum. */
export function storeParts(d: DashboardData, s: Store): View {
  const rows = [...parts(d, s).map((p) => ({ name: p.name, effect: p.effect })), { name: 'Net profit', effect: s.profit - d.stores.estate.profit }];
  const e = d.stores.estate;
  const own = [s.left, s.rent, s.staffing, s.profit];
  const avg = [e.revenue - e.cogs - e.redemption, e.rent, e.staffing, e.profit];
  return {
    option: {
      grid: { ...GRID, top: 28, bottom: 16 },
      tooltip: rowTip(rows, (x) => `<b>${x.name}</b><br/>${signed(x.effect)} a month against the average store`),
      xAxis: { type: 'category', data: rows.map((x) => x.name), axisLine: { onZero: false } },
      yAxis: moneyAxis({ boundaryGap: ['12%', '12%'] }),
      series: [{
        type: 'bar', barWidth: '50%',
        data: rows.map((x, i) => ({ value: x.effect, itemStyle: { color: i === 3 ? SUBJECT : x.effect < 0 ? COLORS.bad : COLORS.accent }, label: { position: x.effect < 0 ? 'bottom' : 'top' } })),
        label: valueLabel(signed),
        markLine: { silent: true, symbol: 'none', label: { show: false }, lineStyle: { color: COLORS.muted, type: 'solid', width: 1 }, data: [{ yAxis: 0 }] },
      }],
    },
    table: {
      columns: ['Part', `${s.store} (£ a month)`, 'Average store (£ a month)', 'Effect on profit (£ a month)'],
      rows: rows.map((x, i) => [i === 0 ? 'Sales after goods and rewards' : x.name, own[i], avg[i], x.effect]),
    },
  };
}

/** A store's average monthly profit by quarter, against all stores. */
export function storeQuarters(d: DashboardData, s: Store): View {
  const q = d.stores.quarter_average;
  return {
    option: {
      grid: GRID, legend: { top: 0, left: 0 }, tooltip: { trigger: 'axis', valueFormatter: (v: unknown) => (typeof v === 'number' ? gbp(v) : String(v)) },
      xAxis: { type: 'category', data: q.map((x) => x.quarter), axisLine: { onZero: false }, axisLabel: { formatter: (v: string) => (v.endsWith('Q1') ? v.slice(0, 4) : v.slice(5)), interval: 0 } },
      yAxis: moneyAxis(),
      series: [
        { name: 'This store', type: 'line', symbolSize: 6, lineStyle: { width: 2.5, color: SUBJECT }, itemStyle: { color: SUBJECT }, data: s.quarters },
        { name: 'All stores', type: 'line', showSymbol: false, lineStyle: { width: 1.5, type: 'dashed', color: CONTEXT }, itemStyle: { color: CONTEXT }, data: q.map((x) => x.profit) },
      ],
    },
    table: { columns: ['Quarter', `${s.store} (£ a month)`, 'All stores (£ a month)'], rows: q.map((x, i) => [x.quarter, s.quarters[i], x.profit]) },
  };
}

// ---- Loyalty ----

/** Adoption against sales, one dot a store, with the least-squares line. */
export function adoptionSales(d: DashboardData): View {
  const p = d.loyalty.points;
  const l = d.loyalty.links.revenue;
  const at = (x: number): [number, number] => [x, l.intercept + (l.per_10pt * x) / 10];
  return {
    option: {
      grid: { ...GRID, top: 28, bottom: 28 },
      tooltip: dotTip(p, (x) => `<b>${x.store}</b><br/>Adoption ${pct(x.adoption)}, sales ${gbp(x.revenue)} a month`),
      xAxis: pctAxis({ min: 0, max: 60, name: 'customers in the loyalty app', nameLocation: 'middle', nameGap: 24 }),
      yAxis: moneyAxis({ min: 40000, max: 80000, name: 'sales a month', nameTextStyle: { align: 'left' } }),
      series: [
        { ...storeDots(p.map((x) => x.store)), symbolSize: 9, itemStyle: { color: SUBJECT, opacity: 0.85 }, data: p.map((x) => [x.adoption, x.revenue]) },
        refLine('Trend', [at(5), at(59)], COLORS.body),
      ],
    },
    marks: marksOf(p.map((x) => x.store)),
    table: { columns: ['Store', 'Adoption %', 'Sales a month (£)', 'Average basket (£)', 'Net profit a month (£)'], rows: p.map((x) => [x.store, x.adoption, x.revenue, x.basket, x.profit]) },
  };
}

/** Extra monthly sales for 10 points more adoption: seen, and what would pay for the rewards. */
export function seenNeeded(d: DashboardData): View {
  const l = d.loyalty.links.revenue;
  const need = d.loyalty.programme.need_per_10pt;
  const cats = ['Seen across stores', 'Needed to break even'];
  return {
    option: {
      grid: { ...GRID, top: 24 },
      tooltip: rowTip([0, 1], (i) => (i === 0 ? `<b>${cats[0]}</b><br/>${gbp(l.per_10pt)} a month (${gbp(l.ci[0])} to ${gbp(l.ci[1])})` : `<b>${cats[1]}</b><br/>${gbp(need)} a month`)),
      xAxis: { type: 'category', data: cats },
      yAxis: { type: 'value', min: -800, max: 800, interval: 400, name: 'sales a month for 10 points more adoption', nameTextStyle: { align: 'left' }, axisLabel: { formatter: (v: number) => gbp(v) } },
      series: [
        { type: 'bar', barWidth: '35%', data: [null, { value: need, itemStyle: { color: CONTEXT } }], label: valueLabel((v) => gbp(v)) },
        intervalSeries([l.ci, null], { values: [l.per_10pt, null], color: SUBJECT }),
        { type: 'scatter', silent: true, symbolSize: 0, data: [[cats[0], l.per_10pt]], label: { show: true, position: 'right', distance: 14, formatter: `+${gbp(l.per_10pt)}`, color: COLORS.body, fontSize: 11 } },
      ],
    },
    table: { columns: ['For 10 points more adoption', 'Sales a month (£)'], rows: [[cats[0], withCi(l.per_10pt, l.ci, 0)], [cats[1], need]] },
  };
}

/** Three groups of 20 stores by adoption: sales with intervals. */
export function adoptionGroups(d: DashboardData): View {
  const g = d.loyalty.groups;
  return {
    option: {
      grid: GRID, tooltip: rowTip(g, (x) => `<b>${x.group}</b>, average ${pct(x.adoption)}<br/>Sales ${gbp(x.revenue)} (${gbp(x.ci[0])} to ${gbp(x.ci[1])})<br/>Basket ${gbp(x.basket, 2)}<br/>Profit ${gbp(x.profit)}`),
      xAxis: { type: 'category', data: g.map((x) => `${x.group} ${x.adoption.toFixed(0)}%`) },
      yAxis: moneyAxis({ min: 0, max: 80000, name: 'sales a month', nameTextStyle: { align: 'left' } }),
      series: [
        { type: 'bar', barWidth: '45%', itemStyle: { color: SUBJECT }, data: g.map((x) => x.revenue), label: { ...valueLabel((v) => gbp(v), 'insideTop'), color: '#0b1511', distance: 18 } },
        intervalSeries(g.map((x) => x.ci), { color: COLORS.body }),
      ],
    },
    table: { columns: ['Stores by adoption', 'Stores', 'Average adoption %', 'Sales a month (£, 95% CI)', 'Average basket (£)', 'Net profit a month (£)'], rows: g.map((x) => [x.group, x.stores, x.adoption, withCi(x.revenue, x.ci, 0), x.basket, x.profit]) },
  };
}

/** Adoption against members' share of sales: one follows from the other. */
export function memberShare(d: DashboardData): View {
  const p = d.loyalty.points;
  return {
    option: {
      grid: { ...GRID, top: 28, bottom: 28 },
      tooltip: dotTip(p, (x) => `<b>${x.store}</b><br/>Adoption ${pct(x.adoption)}, members' share of sales ${pct(x.member_share)}`),
      xAxis: pctAxis({ min: 0, max: 60, name: 'customers in the loyalty app', nameLocation: 'middle', nameGap: 24 }),
      yAxis: pctAxis({ min: 0, max: 60, name: "members' share of sales", nameTextStyle: { align: 'left' } }),
      series: [
        { ...storeDots(p.map((x) => x.store)), symbolSize: 8, itemStyle: { color: SUBJECT, opacity: 0.85 }, data: p.map((x) => [x.adoption, x.member_share]) },
        refLine('Equal shares', [[0, 0], [60, 60]]),
      ],
    },
    marks: marksOf(p.map((x) => x.store)),
    table: { columns: ['Store', 'Adoption %', "Members' share of sales %"], rows: p.map((x) => [x.store, x.adoption, x.member_share]) },
  };
}

/** Average adoption in each region, with the lowest and highest store. */
export function adoptionRegions(d: DashboardData): View {
  const rows = [...d.loyalty.by_region].reverse();
  return {
    option: {
      grid: { ...GRID, top: 8, bottom: 28 },
      tooltip: rowTip(rows, (x) => `<b>${label(x.region)}</b>, ${x.stores} stores<br/>Average ${pct(x.adoption)}<br/>From ${pct(x.min)} to ${pct(x.max)}`),
      xAxis: pctAxis({ min: 0, name: 'average, and the lowest to highest store', nameLocation: 'middle', nameGap: 24 }),
      yAxis: { type: 'category', data: rows.map((x) => `${label(x.region)} (${x.stores})`), axisLabel: { interval: 0 } },
      series: [intervalSeries(rows.map((x) => [x.min, x.max]), { values: rows.map((x) => x.adoption), horizontal: true, color: SUBJECT, name: 'Lowest to highest store' }), { type: 'bar', silent: true, data: rows.map(() => 0) }],
    },
    table: { columns: ['Region', 'Stores', 'Average adoption %', 'Lowest store %', 'Highest store %'], rows: d.loyalty.by_region.map((x) => [label(x.region), x.stores, x.adoption, x.min, x.max]) },
  };
}

// ---- Revenue mix ----

/** Four kinds, none better or worse: the only chart whose colours are names. */
const STREAMS = [['espresso', 'Espresso drinks', COLORS.blue], ['food', 'Food', COLORS.purple], ['filter', 'Filter coffee', COLORS.body], ['beans', 'Retail beans', COLORS.slate]] as const;

export function mixQuarters(d: DashboardData): View {
  const q = d.mix.quarters;
  return {
    option: {
      grid: GRID, legend: { top: 0, left: 0 }, tooltip: { trigger: 'axis', valueFormatter: (v: unknown) => (typeof v === 'number' ? pct(v) : String(v)) },
      xAxis: { type: 'category', data: q.map((x) => x.quarter), axisLabel: { formatter: (v: string) => (v.endsWith('Q1') ? v.slice(0, 4) : v.slice(5)), interval: 0 } },
      yAxis: pctAxis({ min: 0, max: 60 }),
      series: STREAMS.map(([key, name, color]) => ({ name, type: 'line', symbolSize: 5, lineStyle: { width: 2.5, color }, itemStyle: { color }, data: q.map((x) => x[key]) })),
    },
    table: { columns: ['Quarter', ...STREAMS.map(([, n]) => `${n} %`), 'Daily rows'], rows: q.map((x) => [x.quarter, ...STREAMS.map(([key]) => x[key]), x.rows]) },
  };
}

/** Change in each stream's share, in points a year. */
export function mixTrend(d: DashboardData): View {
  const t = d.mix.trend;
  return {
    option: {
      grid: { ...GRID, top: 28 },
      tooltip: rowTip(t, (x) => `<b>${x.stream}</b><br/>${x.per_year > 0 ? '+' : ''}${withCi(x.per_year, x.per_year_ci)} points a year<br/>2023 ${pct(x.y2023)}, 2024 ${pct(x.y2024)}`),
      xAxis: { type: 'category', data: t.map((x) => x.stream) },
      yAxis: { type: 'value', min: -1.5, max: 1.5, name: 'points of share a year', nameTextStyle: { align: 'left' } },
      series: [
        { type: 'bar', data: t.map(() => 0), silent: true, markLine: { silent: true, symbol: 'none', label: { show: false }, lineStyle: { color: COLORS.muted, type: 'solid', width: 1 }, data: [{ yAxis: 0 }] } },
        intervalSeries(t.map((x) => x.per_year_ci), { values: t.map((x) => x.per_year), color: COLORS.body }),
      ],
    },
    table: { columns: ['Stream', 'Share of sales % (95% CI)', '2023 %', '2024 %', 'Points a year (95% CI)'], rows: t.map((x) => [x.stream, withCi(x.share, x.ci, 1), x.y2023, x.y2024, withCi(x.per_year, x.per_year_ci)]) },
  };
}

/** Short names, so six fit side by side on a phone; the tooltip and the table have the full ones. */
const CATEGORY: Record<string, string> = { 'Espresso Drinks': 'Espresso', 'Filter Coffee': 'Filter', 'Cold Drinks': 'Cold', 'Retail Beans': 'Beans', Merchandise: 'Merch' };

/** Margin and pounds earned per item in each catalogue category. */
export function categoryMargins(d: DashboardData): View {
  const c = d.mix.categories;
  // The title names the best of each panel.
  const bars = (key: 'margin' | 'profit_unit') => {
    const top = Math.max(...c.map((x) => x[key]));
    return c.map((x) => ({ value: x[key], itemStyle: { color: x[key] === top ? SUBJECT : CONTEXT } }));
  };
  return {
    option: {
      tooltip: rowTip(c, (x) => `<b>${x.category}</b>, ${x.products} products<br/>Margin ${pct(x.margin)} (${pct(x.min)} to ${pct(x.max)})<br/>Average price ${gbp(x.price, 2)}, earns ${gbp(x.profit_unit, 2)}`),
      ...twoPanels(c.map((x) => CATEGORY[x.category] ?? x.category),
        { name: 'Gross margin', yAxis: { min: 0, max: 100, interval: 25, axisLabel: { formatter: '{value}%' } }, series: [{ name: 'Gross margin', type: 'bar', barWidth: '50%', data: bars('margin'), label: valueLabel((v) => pct(v)) }] },
        { name: 'Earned per item sold', yAxis: { min: 0, max: 12, interval: 4, axisLabel: { formatter: '£{value}' } }, series: [{ name: 'Earned per item', type: 'bar', barWidth: '50%', data: bars('profit_unit'), label: valueLabel((v) => gbp(v, 2)) }] }),
    },
    table: { columns: ['Category', 'Products', 'Average margin %', 'Lowest %', 'Highest %', 'Average price (£)', 'Earned per item (£)'], rows: c.map((x) => [x.category, x.products, x.margin, x.min, x.max, x.price, x.profit_unit]) },
  };
}

// ---- Calendar ----

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const weekendColor = (day: string) => (day.startsWith('S') ? SUBJECT : CONTEXT);

/** Sales per day and per staff hour, by day of the week. */
export function weekdays(d: DashboardData): View {
  const w = d.calendar.week;
  const bars = (key: 'revenue' | 'per_hour') => w.map((x) => ({ value: x[key], itemStyle: { color: weekendColor(x.day) } }));
  return {
    option: {
      tooltip: rowTip(w, (x) => `<b>${x.day}</b><br/>Sales ${gbp(x.revenue)} (${gbp(x.ci[0])} to ${gbp(x.ci[1])})<br/>Staff hours ${x.hours.toFixed(1)}<br/>${gbp(x.per_hour, 1)} per staff hour`),
      ...twoPanels(w.map((x) => x.day.slice(0, 3)),
        { name: 'Sales a day', yAxis: { min: 0, max: 3000, interval: 1000, axisLabel: { formatter: k } }, series: [{ name: 'Sales', type: 'bar', barWidth: '50%', data: bars('revenue'), label: valueLabel((v) => gbp(v)) }] },
        { name: 'Sales per staff hour', yAxis: { min: 0, max: 75, interval: 25, axisLabel: { formatter: '£{value}' } }, series: [{ name: 'Per staff hour', type: 'bar', barWidth: '50%', data: bars('per_hour'), label: valueLabel((v) => gbp(v, 0)) }] }),
    },
    table: { columns: ['Day', 'Sales (£, 95% CI)', 'Staff hours', 'Sales per staff hour (£)', 'Rows'], rows: w.map((x) => [x.day, withCi(x.revenue, x.ci, 0), x.hours, x.per_hour, x.rows]) },
  };
}

/** Sales on a bank holiday against the same weekday without one, by format. */
export function bankHolidays(d: DashboardData): View {
  const b = d.calendar.bank;
  const name = (x: (typeof b)[number]) => `${label(x.format)} (${x.rows} days)`;
  const drop = (r: number) => (r - 1) * 100;
  return {
    option: {
      grid: { ...GRID, top: 28 },
      tooltip: rowTip(b, (x) => `<b>${label(x.format)}</b><br/>${gbp(x.revenue)} against ${gbp(x.usual)} usually<br/>${pct(drop(x.ratio))} (${pct(drop(x.ci[0]))} to ${pct(drop(x.ci[1]))})`),
      xAxis: { type: 'category', data: b.map(name), position: 'top' },
      yAxis: pctAxis({ min: -60, max: 0 }),
      series: [
        { type: 'bar', barWidth: '35%', data: b.map((x, i) => ({ value: drop(x.ratio), itemStyle: { color: i === 0 ? SUBJECT : CONTEXT } })), label: { ...valueLabel((v) => pct(v, 0), 'insideTop'), color: '#0b1511', fontSize: 12 } },
        intervalSeries(b.map((x) => [drop(x.ci[0]), drop(x.ci[1])]), { color: COLORS.body }),
      ],
    },
    table: { columns: ['Format', 'Bank holiday rows', 'Sales on a bank holiday (£)', 'Same weekday otherwise (£)', 'Change % (95% CI)', 'Staff hours'], rows: b.map((x) => [label(x.format), x.rows, x.revenue, x.usual, withCi(drop(x.ratio), [drop(x.ci[0]), drop(x.ci[1])], 1), x.hours]) },
  };
}

/** "Nov" from "2024-11"; the axis has the year. */
const monthShort = (m: string) => MONTHS[Number(m.slice(5)) - 1];

/** The estate's monthly profit with the band that chance alone would give. */
export function monthlyProfit(d: DashboardData): View {
  const m = d.calendar.months;
  const s = d.calendar.season;
  const [lo, hi] = s.band;
  return {
    option: {
      grid: { ...GRID, right: 24 },
      tooltip: rowTip(m, (x) => `<b>${x.month}</b><br/>Profit ${gbp(x.profit)}<br/>Sales ${gbp(x.revenue)}`),
      xAxis: { type: 'category', data: m.map((x) => x.month), axisLabel: { formatter: (v: string) => (v.endsWith('01') ? v.slice(0, 4) : v.endsWith('07') ? 'Jul' : ''), interval: 0 } },
      yAxis: moneyAxis({ min: 400000, max: 1000000, name: 'net profit, all stores', nameTextStyle: { align: 'left' } }),
      series: [{
        name: 'Net profit', type: 'line', symbolSize: 5, lineStyle: { width: 2.5, color: SUBJECT }, itemStyle: { color: SUBJECT }, data: m.map((x) => x.profit),
        markArea: { silent: true, itemStyle: { color: 'rgba(144,164,174,0.12)' }, label: { color: COLORS.muted, fontSize: 10, position: 'insideTopLeft' }, data: [[{ name: 'Expected from chance alone (95%)', yAxis: lo }, { yAxis: hi }]] },
        markPoint: callout([
          { x: s.worst, y: s.worst_profit, text: `Worst: ${monthShort(s.worst)}`, position: 'bottom' },
          { x: s.best, y: s.best_profit, text: `Best: ${monthShort(s.best)}`, position: 'top' },
        ]),
      }],
    },
    table: { columns: ['Month', 'Net profit, all stores (£)', 'Sales, all stores (£)'], rows: m.map((x) => [x.month, x.profit, x.revenue]) },
  };
}

/** The same calendar months in 2023 and 2024. */
export function yearsByMonth(d: DashboardData): View {
  const m = d.calendar.months;
  const [a, b] = [m.slice(0, 12), m.slice(12)];
  const line = (name: string, rows: typeof m, color: string) => ({ name, type: 'line', symbolSize: 5, lineStyle: { width: 2.5, color }, itemStyle: { color }, data: rows.map((x) => x.profit) });
  return {
    option: {
      grid: GRID, legend: { top: 0, left: 0 }, tooltip: { trigger: 'axis', valueFormatter: (v: unknown) => (typeof v === 'number' ? gbp(v) : String(v)) },
      xAxis: { type: 'category', data: MONTHS },
      yAxis: moneyAxis({ min: 400000, max: 1000000 }),
      series: [line('2023', a, CONTEXT), line('2024', b, SUBJECT)],
    },
    table: { columns: ['Month', 'Net profit 2023 (£)', 'Net profit 2024 (£)'], rows: MONTHS.map((x, i) => [x, a[i].profit, b[i].profit]) },
  };
}

/** Sales on ordinary days, school holidays, the Christmas period and bank holidays. */
export function dayTypes(d: DashboardData): View {
  const t = [...d.calendar.types].sort((a, b) => b.revenue - a.revenue);
  return {
    option: {
      grid: GRID, tooltip: rowTip(t, (x) => `<b>${x.type}</b><br/>Sales ${gbp(x.revenue)} (${gbp(x.ci[0])} to ${gbp(x.ci[1])})<br/>Staff hours ${x.hours.toFixed(1)}`),
      xAxis: { type: 'category', data: t.map((x) => x.type), axisLabel: { interval: 0, width: 110, overflow: 'break' } },
      yAxis: { type: 'value', min: 0, max: 2500, name: 'sales a day', nameTextStyle: { align: 'left' }, axisLabel: { formatter: '£{value}' } },
      series: [
        { type: 'bar', barWidth: '45%', data: t.map((x) => ({ value: x.revenue, itemStyle: { color: x.type.startsWith('Bank') ? SUBJECT : CONTEXT } })) },
        intervalSeries(t.map((x) => x.ci), { color: COLORS.body }),
      ],
    },
    table: { columns: ['Type of day', 'Sales a day (£, 95% CI)', 'Staff hours', 'Rows'], rows: t.map((x) => [x.type, withCi(x.revenue, x.ci, 0), x.hours, x.rows]) },
  };
}

// ---- New sites and method ----

/** Every store's rent and staffing against the lines for a 20% margin and for break-even at the chosen sales. */
export function siteMap(d: DashboardData, site: Site): View {
  const s = d.stores.stores;
  const left = d.stores.site.left_pct / 100;
  const X = 16000;
  const line = (name: string, total: number, color: string) => refLine(name, [[0, total], [X, total - X]], color);
  const twenty = site.revenue * (left - 0.2);
  const zero = site.revenue * left;
  // Labels sit where no store is: break-even above its left end, the 20% line below its right end.
  const end = (text: string, color: string, total: number, right = false) => ({ type: 'scatter', silent: true, symbolSize: 0, data: [right ? [X, total - X] : [0, total]], label: { show: right ? total - X > 3000 : total < 39000, position: right ? 'left' : 'right', distance: 8, offset: [0, right ? 14 : -12], formatter: text, color, fontSize: 11 } });
  return {
    option: {
      grid: { ...GRID, top: 28, bottom: 28 },
      tooltip: { trigger: 'item', formatter: (p: P & { seriesIndex: number }) => { const x = s[p.dataIndex]; return p.seriesIndex === 0 ? `<b>${x.store}</b>, ${label(x.region)}<br/>Rent ${gbp(x.rent)}, staffing ${gbp(x.staffing)}<br/>Margin ${pct(x.margin)}` : p.seriesIndex === 1 ? `<b>Your site</b><br/>Rent ${gbp(site.rent)}, staffing ${gbp(site.staffing)}` : ''; } },
      xAxis: moneyAxis({ min: 0, max: X, interval: 4000, name: 'rent a month', nameLocation: 'middle', nameGap: 24 }),
      yAxis: moneyAxis({ min: 0, max: 40000, name: 'staffing a month', nameTextStyle: { align: 'left' } }),
      series: [
        { ...storeDots(s.map((x) => x.store)), symbolSize: 8, data: s.map((x) => ({ value: [x.rent, x.staffing], itemStyle: { color: isLondon(x) ? SUBJECT : CONTEXT, opacity: 0.8 } })) },
        { type: 'scatter', symbol: 'diamond', symbolSize: 18, z: 6, itemStyle: { color: COLORS.body, borderColor: '#0b1511', borderWidth: 1 }, data: [[site.rent, site.staffing]], label: { show: true, position: 'top', formatter: 'Your site', color: COLORS.body, fontSize: 11, textBorderColor: COLORS.surface, textBorderWidth: 3 } },
        line('20% margin', twenty, COLORS.accent),
        line('Break-even', zero, COLORS.bad),
        end('20% margin, more below', COLORS.accent, twenty, true),
        end('Break-even', COLORS.bad, zero),
      ],
    },
    marks: marksOf(s.map((x) => x.store)),
    table: { columns: ['Store', 'Region', 'Rent (£)', 'Staffing (£)', 'Together (£)', 'Margin %'], rows: [...s].sort((a, b) => a.rent + a.staffing - b.rent - b.staffing).map((x) => [x.store, label(x.region), x.rent, x.staffing, x.rent + x.staffing, x.margin]) },
  };
}

/** Observed spread of store averages against what month-to-month noise alone would give. */
export function spreadNoise(d: DashboardData): View {
  const s = d.stores.spread;
  const short = (x: number) => (x < 1000 ? gbp(x) : `£${(x / 1000).toFixed(1)}k`);
  const rows = [['Sales', s.revenue], ['Rent', s.rent], ['Staffing', s.staffing], ['Net profit', s.profit]] as const;
  return {
    option: {
      grid: GRID, legend: { top: 0, left: 0 }, tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: (v: unknown) => (typeof v === 'number' ? gbp(v) : String(v)) },
      xAxis: { type: 'category', data: rows.map(([n]) => n) },
      yAxis: { type: 'value', axisLabel: { formatter: (v: number) => gbp(v) } },
      series: [
        { name: 'Seen between stores', type: 'bar', barWidth: '30%', itemStyle: { color: SUBJECT }, data: rows.map(([, x]) => x.sd), label: valueLabel(short) },
        { name: 'Expected from noise alone', type: 'bar', barWidth: '30%', itemStyle: { color: CONTEXT }, data: rows.map(([, x]) => x.noise_sd), label: valueLabel(short) },
      ],
    },
    table: { columns: ['Measure', 'Spread seen (SD, £)', 'Expected from noise (£)', 'F', 'Correlation 2023 to 2024'], rows: rows.map(([n, x]) => [n, x.sd, x.noise_sd, x.f, x.repeat_r]) },
  };
}
