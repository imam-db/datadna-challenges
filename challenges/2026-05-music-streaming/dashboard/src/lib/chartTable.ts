// A chart's numbers as a table (spec docs/specs/2026-05-chart-tables.md).
// Built from the ECharts option the card already makes, so the table always shows what the chart shows.
import { fmtCompact, yearTick } from '../charts/common';

export interface ChartTable {
  columns: string[];
  /** Each row: label first, then one formatted cell per remaining column. */
  rows: string[][];
}

type Obj = Record<string, unknown>;
type Fmt = (v: number) => string;

const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const list = (v: unknown): Obj[] => (Array.isArray(v) ? v.filter(isObj) : isObj(v) ? [v] : []);
/** Formatters made for axis ticks, not for exact values. */
const SKIP = new Set<unknown>([fmtCompact, yearTick]);

export function plainNumber(v: number): string {
  if (Number.isInteger(v)) return v.toLocaleString('en-US');
  return v.toLocaleString('en-US', { maximumFractionDigits: Math.abs(v) < 1 ? 3 : 2 });
}

function valueOf(d: unknown): number | null {
  const v = isObj(d) ? d.value : d;
  if (Array.isArray(v)) return valueOf(v[v.length - 1]);
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

function labelOf(d: unknown): string {
  return String(isObj(d) ? d.value ?? '' : d ?? '');
}

/** The formatter from a tooltip valueFormatter or an axis label formatter, if usable. */
function formatterFrom(source: unknown): Fmt | null {
  if (typeof source === 'function' && !SKIP.has(source)) {
    return (v) => {
      const out = (source as (v: number) => unknown)(v);
      return typeof out === 'string' || typeof out === 'number' ? String(out) : plainNumber(v);
    };
  }
  if (typeof source === 'string' && source.includes('{value}')) return (v) => source.replace('{value}', plainNumber(v));
  return null;
}

const fixed = (v: number, digits: number) => v.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });

/**
 * The unit of an axis, read from its label formatter, with exact values: tick labels are rounded
 * ($5, 39%), a table should not be. Dollars get cents, percentages one decimal (scaled by 100 when
 * the axis shows fractions as percent), seconds one decimal.
 */
function axisFormatter(axis: Obj | undefined): Fmt | null {
  const label = axis && isObj(axis.axisLabel) ? axis.axisLabel : undefined;
  const tick = label ? formatterFrom(label.formatter) : null;
  if (!tick) return null;
  const sample = tick(0.25).trim();
  const n = Number(sample.replace(/[^0-9.-]/g, ''));
  if (sample.startsWith('$') || sample.startsWith('-$')) return (v) => `${v < 0 ? '-' : ''}$${fixed(Math.abs(v), 2)}`;
  if (sample.endsWith('%')) return Math.abs(n - 25) < 1e-9 ? (v) => `${fixed(v * 100, 1)}%` : (v) => `${fixed(v, 1)}%`;
  if (/\d\s?s$/.test(sample)) return (v) => `${fixed(v, 1)} s`;
  return null;
}

function tooltipFormatter(t: unknown): Fmt | null {
  return isObj(t) ? formatterFrom(t.valueFormatter) : null;
}

const cell = (v: number | null, fmt: Fmt) => (v === null ? '–' : fmt(v));
const isMonths = (labels: string[]) => labels.length > 0 && labels.every((l) => /^\d{4}-\d{2}$/.test(l));

function seriesNames(series: Obj[]): string[] {
  const unnamed = series.filter((s) => !s.name).length;
  let n = 0;
  return series.map((s) => (s.name ? String(s.name) : unnamed > 1 ? `Value ${++n}` : 'Value'));
}

/** The chart as a table, or null when its shape is not one this knows. */
export function chartTable(option: unknown): ChartTable | null {
  if (!isObj(option)) return null;
  const series = list(option.series);
  if (series.length === 0) return null;
  const optionTip = tooltipFormatter(option.tooltip);
  const fmtFor = (s: Obj, axis?: Obj) => tooltipFormatter(s.tooltip) ?? optionTip ?? axisFormatter(axis) ?? plainNumber;

  const first = series[0];
  if (first.type === 'sankey') {
    const links = list(first.links ?? first.edges);
    if (!links.length) return null;
    const fmt = fmtFor(first);
    return { columns: ['From', 'To', 'Value'], rows: links.map((l) => [String(l.source), String(l.target), cell(valueOf(l.value), fmt)]) };
  }
  if (first.type === 'pie') {
    const data = list(first.data);
    if (!data.length) return null;
    const fmt = fmtFor(first);
    return { columns: ['Category', String(first.name ?? 'Value')], rows: data.map((d) => [String(d.name), cell(valueOf(d.value), fmt)]) };
  }

  const xs = list(option.xAxis);
  const ys = list(option.yAxis);
  const catData = (a: Obj | undefined) => (a && a.type === 'category' && Array.isArray(a.data) ? (a.data as unknown[]).map(labelOf) : null);

  if (first.type === 'heatmap') {
    const cols = catData(xs[0]);
    const rowsL = catData(ys[0]);
    if (!cols || !rowsL) return null;
    const fmt = fmtFor(first);
    const grid = rowsL.map(() => cols.map(() => null as number | null));
    for (const d of Array.isArray(first.data) ? first.data : []) {
      const v = isObj(d) ? d.value : d;
      if (!Array.isArray(v) || v.length < 3) continue;
      const [x, y, val] = v as [number, number, unknown];
      if (grid[y] && x in grid[y]) grid[y][x] = valueOf(val);
    }
    // A one-row strip (fraud by hour) reads better as one column.
    if (rowsL.length === 1) return { columns: ['Category', rowsL[0]], rows: cols.map((c, j) => [c, cell(grid[0][j], fmt)]) };
    return { columns: ['', ...cols], rows: rowsL.map((r, i) => [r, ...grid[i].map((v) => cell(v, fmt))]) };
  }

  if (!series.every((s) => s.type === 'bar' || s.type === 'line')) return null;
  // The category axis: x for vertical charts, y for horizontal ones.
  const xCat = catData(xs[0]);
  const yCat = xCat ? null : catData(ys[0]);
  const labels = xCat ?? yCat;
  if (!labels) return null;
  const valueAxes = xCat ? ys : xs;
  const indexKey = xCat ? 'yAxisIndex' : 'xAxisIndex';
  const names = seriesNames(series);
  const fmts = series.map((s) => fmtFor(s, valueAxes[Number(s[indexKey] ?? 0)] ?? valueAxes[0]));
  const datas = series.map((s) => (Array.isArray(s.data) ? s.data : []));
  const rows = labels.map((l, i) => [l, ...datas.map((d, k) => cell(valueOf(d[i]), fmts[k]))]);
  // A horizontal chart draws its first category at the bottom; the table reads top to bottom like the chart.
  if (yCat && !ys[0].inverse) rows.reverse();
  return { columns: [isMonths(labels) ? 'Month' : 'Category', ...names], rows };
}
