// Two helpers from docs/specs/2026-12-sparklines-panels-intervals.md:
// - twoPanels: two measures with different units on one shared x axis, as two stacked panels each with its own
//   scale, instead of one plot with a left and a right value axis.
// - intervalSeries: 95% confidence intervals drawn as whiskers (with an optional dot for the estimate).
type Obj = Record<string, unknown>;

export interface Panel {
  /** Names the panel's value axis, shown above it. */
  name: string;
  yAxis?: Obj;
  series: Obj[];
}

/** Grid, axes and series for two stacked panels sharing their categories; spread the result into an option. */
export function twoPanels(categories: string[], top: Panel, bottom: Panel, o: { xAxis?: Obj; right?: number; top?: number } = {}): Obj {
  const side = { left: 8, right: o.right ?? 24, containLabel: true };
  const x = (i: number) => ({
    type: 'category', data: categories, gridIndex: i, ...o.xAxis,
    ...(i === 0 ? { axisLabel: { show: false }, axisTick: { show: false } } : {}),
  });
  const y = (i: number, p: Panel) => ({
    type: 'value', gridIndex: i, name: p.name, nameLocation: 'end', nameGap: 10, nameTextStyle: { align: 'left', fontSize: 11 }, splitNumber: 3, ...p.yAxis,
  });
  return {
    grid: [{ ...side, top: o.top ?? 26, bottom: '55%' }, { ...side, top: '58%', bottom: 8 }],
    xAxis: [x(0), x(1)],
    yAxis: [y(0, top), y(1, bottom)],
    axisPointer: { link: [{ xAxisIndex: 'all' }] },
    series: [
      ...top.series.map((s) => ({ ...s, xAxisIndex: 0, yAxisIndex: 0 })),
      ...bottom.series.map((s) => ({ ...s, xAxisIndex: 1, yAxisIndex: 1 })),
    ],
  };
}

type CI = readonly [number, number] | number[] | null | undefined;
interface Api { value: (i: number) => number; coord: (p: number[]) => number[]; size: (p: number[]) => number[] }

/**
 * A custom series drawing one whisker per category: the 95% interval, capped at both ends, and a dot at the
 * estimate when `values` is given. `offset` shifts it across the category band (a fraction of the band), so two
 * estimates can sit side by side.
 */
export function intervalSeries(cis: CI[], o: { name?: string; values?: (number | null)[]; horizontal?: boolean; color?: string; offset?: number } = {}): Obj {
  const color = o.color ?? '#cbd5e1';
  return {
    type: 'custom', name: o.name ?? '95% interval', z: 5,
    data: cis.map((c, i) => [i, o.values?.[i] ?? NaN, c ? c[0] : NaN, c ? c[1] : NaN]),
    encode: o.horizontal ? { y: 0, x: [1, 2, 3] } : { x: 0, y: [1, 2, 3] },
    itemStyle: { color },
    renderItem: (_: unknown, api: Api) => {
      const i = api.value(0), v = api.value(1), lo = api.value(2), hi = api.value(3);
      if (!Number.isFinite(lo) || !Number.isFinite(hi)) return null;
      const h = !!o.horizontal;
      const band = h ? api.size([0, 1])[1] : api.size([1, 0])[0];
      const shift = (o.offset ?? 0) * band;
      const at = (val: number) => { const p = api.coord(h ? [val, i] : [i, val]); return h ? [p[0], p[1] + shift] : [p[0] + shift, p[1]]; };
      const a = at(lo), b = at(hi), cap = 4;
      const style = { stroke: color, lineWidth: 1.5 };
      const capLine = (p: number[]) => ({ type: 'line', shape: h ? { x1: p[0], y1: p[1] - cap, x2: p[0], y2: p[1] + cap } : { x1: p[0] - cap, y1: p[1], x2: p[0] + cap, y2: p[1] }, style });
      const children: Obj[] = [{ type: 'line', shape: { x1: a[0], y1: a[1], x2: b[0], y2: b[1] }, style }, capLine(a), capLine(b)];
      if (Number.isFinite(v)) { const c = at(v); children.push({ type: 'circle', shape: { cx: c[0], cy: c[1], r: 4.5 }, style: { fill: color, stroke: '#0b1511', lineWidth: 1 } }); }
      return { type: 'group', children };
    },
  };
}

/** "0.16 (−0.21 to 0.48)" for tables and text. */
export function withCi(v: number | null | undefined, ci: CI, digits = 2): string {
  if (v === null || v === undefined) return '–';
  const f = (x: number) => (x < 0 ? `−${Math.abs(x).toFixed(digits)}` : x.toFixed(digits));
  return ci ? `${f(v)} (${f(ci[0])} to ${f(ci[1])})` : f(v);
}

/** "−0.21 to 0.48" */
export function ciRange(ci: CI, digits = 2): string | null {
  if (!ci) return null;
  const f = (x: number) => (x < 0 ? `−${Math.abs(x).toFixed(digits)}` : x.toFixed(digits));
  return `${f(ci[0])} to ${f(ci[1])}`;
}

/** Marks points of a chart with a short label (docs/specs/2026-12-annotations-and-last-intervals.md): spread as a series' `markPoint`. */
export function callout(points: { x: string; y: number; text: string; position?: string; distance?: number }[], o: { color?: string; dot?: boolean } = {}): Obj {
  const color = o.color ?? '#e8e8e8';
  return {
    silent: true, symbol: 'circle', symbolSize: o.dot === false ? 0 : 8, itemStyle: { color },
    data: points.map((p) => ({
      coord: [p.x, p.y], value: p.text,
      label: { show: true, formatter: p.text, position: p.position ?? 'top', distance: p.distance ?? 6, color, fontSize: 11 },
    })),
  };
}
