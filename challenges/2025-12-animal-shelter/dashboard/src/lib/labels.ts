// Direct labels (docs/specs/2026-12-direct-labels.md): a line chart names its lines at their ends
// instead of in a legend the reader has to match by colour. Shared by the three dashboards; keep the copies identical.
import type { EChartsCoreOption } from '../charts/echarts';

type Obj = Record<string, unknown>;
const arr = (x: unknown): Obj[] => (Array.isArray(x) ? x : x ? [x] : []) as Obj[];

/** About 6.2 px a character at 11 px, plus the gap between the line end and its label. */
const labelWidth = (name: string) => Math.ceil(name.length * 6.2) + 14;
/** Smallest distance between two label centres: one line of 11 px text. */
const GAP = 13;
/** Height the x-axis labels take under the plot. */
const X_LABELS = 22;

const yOf = (d: unknown): number | null => {
  const v = d && typeof d === 'object' && !Array.isArray(d) ? (d as Obj).value : d;
  const y = Array.isArray(v) ? v[1] : v;
  return typeof y === 'number' && Number.isFinite(y) ? y : null;
};

/** Axis ends the way ECharts rounds them: to a 1, 2 or 5 step, about five ticks. */
function niceExtent(lo: number, hi: number): [number, number] {
  if (hi === lo) return [lo - 1, hi + 1];
  const raw = (hi - lo) / 5;
  const p = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * p).find((s) => s >= raw) ?? 10 * p;
  return [Math.floor(lo / step) * step, Math.ceil(hi / step) * step];
}

const px = (v: unknown, height: number, fallback: number) =>
  typeof v === 'number' ? v : typeof v === 'string' && v.endsWith('%') ? (parseFloat(v) / 100) * height : fallback;

/**
 * Vertical nudges, in pixels, that keep the end labels at least GAP apart, as close as they can be
 * to their own line ends. `ys` are the line ends in pixels from the top of the plot, `h` its height.
 */
export function spread(ys: number[], h: number): number[] {
  const order = ys.map((y, i) => ({ y, i })).sort((a, b) => a.y - b.y);
  const placed = order.map((o) => o.y);
  for (let k = 1; k < placed.length; k++) placed[k] = Math.max(placed[k], placed[k - 1] + GAP);
  // Pushed past the bottom of the plot: move the stack back up, keeping the gaps.
  const last = placed.length - 1;
  if (last >= 0 && placed[last] > h) {
    placed[last] = h;
    for (let k = last - 1; k >= 0; k--) placed[k] = Math.min(placed[k], placed[k + 1] - GAP);
  }
  const out = new Array<number>(ys.length);
  order.forEach((o, k) => (out[o.i] = Math.round(placed[k] - o.y)));
  return out;
}

/**
 * A chart whose legend names only lines gets those names at the line ends and loses its legend.
 * Left alone: charts with bars, scatter or anything else in the legend, a single unnamed line,
 * and charts too narrow to give the labels under 30% of their width (the legend stays there).
 * Pure: returns a new option and leaves the input alone.
 */
export function directLabels(option: EChartsCoreOption, width: number, height = 260): EChartsCoreOption {
  const o = option as Obj;
  if (!o.legend || width <= 0) return option;
  const series = arr(o.series);
  const named = series.filter((s) => typeof s.name === 'string' && s.name !== '');
  if (named.length < 2 || named.some((s) => s.type !== 'line')) return option;
  const room = Math.max(...named.map((s) => labelWidth(String(s.name))));
  if (room > width * 0.3) return option;

  const out: Obj = { ...o, legend: undefined };
  const grids: Obj[] = arr(o.grid).map((g, i) => ({
    ...g,
    right: Math.max(Number(g.right ?? 0), room),
    // The legend row is gone; the first grid keeps room for an axis name and the top tick label.
    ...(i === 0 && typeof g.top === 'number' ? { top: Math.max(Number(g.top) - 24, arr(o.yAxis).some((y) => y.name) ? 28 : 16) } : {}),
  }));
  out.grid = grids.length ? grids : { right: room };
  const yAxes = arr(o.yAxis);

  // Where each line ends, in pixels from the top of its plot, so that close ends can be pulled apart.
  const nudge = new Map<Obj, number>();
  const byAxis = new Map<number, Obj[]>();
  for (const s of named) {
    const k = Number(s.yAxisIndex ?? 0);
    byAxis.set(k, [...(byAxis.get(k) ?? []), s]);
  }
  for (const [k, ss] of byAxis) {
    const axis = yAxes[k] ?? {};
    const g = grids[Number(axis.gridIndex ?? 0)] ?? grids[0] ?? {};
    const top = px(g.top, height, 60);
    const bottom = px(g.bottom, height, 60);
    const h = Math.max(height - top - bottom - (g.bottom === undefined || typeof g.bottom === 'number' ? X_LABELS : 0), 40);
    const values = ss.flatMap((s) => arr(s.data).map(yOf)).filter((v): v is number => v !== null);
    const all = series.filter((s) => Number(s.yAxisIndex ?? 0) === k).flatMap((s) => (Array.isArray(s.data) ? s.data : []).map(yOf)).filter((v): v is number => v !== null);
    if (!values.length) continue;
    // A value axis starts at zero unless it has its own minimum or is set to scale.
    const withZero = axis.min === undefined && !axis.scale ? [0] : [];
    const [nLo, nHi] = niceExtent(Math.min(...all, ...withZero), Math.max(...all, ...withZero));
    const lo = typeof axis.min === 'number' ? axis.min : nLo;
    const hi = typeof axis.max === 'number' ? axis.max : nHi;
    const ends = ss.map((s) => {
      const ys = (Array.isArray(s.data) ? s.data : []).map(yOf).filter((v): v is number => v !== null);
      const v = ys[ys.length - 1] ?? lo;
      return ((hi - v) / (hi - lo || 1)) * h;
    });
    spread(ends, h).forEach((dy, i) => nudge.set(ss[i], dy));
  }

  out.series = series.map((s) => {
    if (!named.includes(s)) return s;
    const color = ((s.lineStyle as Obj | undefined)?.color ?? (s.itemStyle as Obj | undefined)?.color) as string | undefined;
    return { ...s, endLabel: { show: true, formatter: '{a}', fontSize: 11, distance: 6, offset: [0, nudge.get(s) ?? 0], color: color ?? 'inherit', textBorderWidth: 0 } };
  });
  return out as EChartsCoreOption;
}
