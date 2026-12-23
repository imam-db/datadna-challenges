import type { EChartsCoreOption } from '../charts/echarts';

/** Charts narrower than this get the compact layout. */
export const COMPACT_BELOW = 420;

type Obj = Record<string, unknown>;
const arr = (x: unknown): Obj[] => (Array.isArray(x) ? x : x ? [x] : []) as Obj[];

/** Extra room, in pixels, for the names of a horizontal chart. */
const NAME_MARGIN = 12;

/**
 * Wide charts: more room left of the names of a horizontal chart. ECharts' estimate of their width came out about
 * 6 px short, so a small difference in how a system draws text cut off the longest names.
 * Pure: returns a new option and leaves the input alone.
 */
export function nameMargin(option: EChartsCoreOption): EChartsCoreOption {
  const o = option as Obj;
  const grids = arr(o.grid);
  const ys = arr(o.yAxis);
  if (grids.length !== 1 || ys.length !== 1 || ys[0].type !== 'category' || typeof grids[0].left !== 'number') return option;
  return { ...o, grid: { ...grids[0], left: grids[0].left + NAME_MARGIN } } as EChartsCoreOption;
}

/**
 * Narrow-screen version of a chart option: legends move to one scrolling line at the top,
 * category labels wrap to the width of their slot, and labels get a smaller font.
 * Pure: returns a new option and leaves the input alone.
 */
export function compact(option: EChartsCoreOption, width: number): EChartsCoreOption {
  const o = { ...(option as Obj) };
  const small = { fontSize: 10 };

  const legends = arr(o.legend);
  const hadSideLegend = legends.some((l) => l.orient === 'vertical');
  if (legends.length) {
    o.legend = legends.map((l) => ({ ...l, type: 'scroll', orient: 'horizontal', top: 0, left: 0, right: 0, bottom: undefined, itemGap: 8, itemWidth: 10, itemHeight: 10, pageIconSize: 10, textStyle: { ...(l.textStyle as Obj), ...small } }));
  }

  const grids = arr(o.grid);
  if (grids.length) {
    // Stacked panels (two grids): only the outer edges move; the inner ones are percentages that keep the split.
    const px = (v: unknown, min: number) => (typeof v === 'string' ? v : Math.max(Number(v ?? 0), min));
    o.grid = grids.map((g, i) => ({
      ...g, left: 4, right: hadSideLegend ? 12 : Math.min(Number(g.right ?? 12), 16),
      top: i === 0 && legends.length ? px(g.top, 40) : g.top,
      bottom: i === grids.length - 1 ? px(g.bottom, 14) : g.bottom,
    }));
  }

  // Width a category gets on the x axis: chart width less the value-axis labels, split evenly.
  const plot = Math.max(width - 48, 120);
  const xs = arr(o.xAxis);
  if (xs.length) {
    o.xAxis = xs.map((x) => {
      const label: Obj = { ...(x.axisLabel as Obj), ...small };
      if (x.type === 'category' && Array.isArray(x.data)) {
        const n = x.data.length;
        const slot = Math.max(Math.floor(plot / n) - 4, 28);
        // About 5.6 px a character at 10 px. Wrap to the slot; if a word is wider than its slot, drop to 9 px,
        // where a very long word may still be split. Tilted or upright labels were tried and threw the value axis off.
        const longestWord = Math.max(...x.data.map((c) => Math.max(...String(c).split(/\s+/).map((w) => w.length))));
        // A word still too wide at 9 px may borrow up to 30% of the neighbouring slots rather than be split
        // (a formatter that inserted line breaks threw the value axis off in ECharts).
        const wide = Math.min(Math.ceil(longestWord * 5.0) + 2, Math.floor((plot / n) * 1.3));
        if (n <= 8) Object.assign(label, { interval: 0, width: slot, overflow: 'break', lineHeight: 12 }, longestWord * 5.6 > slot ? { fontSize: 9, lineHeight: 11, width: Math.max(slot, wide) } : {});
      }
      return { ...x, axisLabel: label, nameTextStyle: { ...(x.nameTextStyle as Obj), ...small } };
    });
  }
  const ys = arr(o.yAxis);
  if (ys.length) {
    o.yAxis = ys.map((y) => {
      const label: Obj = { ...(y.axisLabel as Obj), ...small };
      if (y.type === 'category') Object.assign(label, { width: Math.round(width * 0.32), overflow: label.overflow ?? 'truncate' });
      return { ...y, axisLabel: label };
    });
  }

  // Names on the value side of a horizontal chart: ECharts estimates their room and came out up to 20 px short,
  // cutting off the first letters. Set it from the longest name instead, about 5.2 px a character at 10 px.
  const names = ys.length === 1 && ys[0].type === 'category' && Array.isArray(ys[0].data) ? ys[0].data.map(String) : [];
  if (names.length && grids.length === 1) {
    const room = Math.min(Math.round(width * 0.32), Math.ceil(Math.max(...names.map((n) => n.length)) * 5.2));
    const g = arr(o.grid)[0];
    o.grid = [{ ...g, containLabel: false, left: room + 12, bottom: Number(g.bottom ?? 0) + 20 }];
  }

  o.series = arr(o.series).map((s) => {
    const label = s.label as Obj | undefined;
    const many = arr(o.series).length > 2;
    // With four bars to a group there is no room for value labels; the tooltip and the table keep the numbers.
    const out: Obj = label?.show ? { ...s, label: { ...label, fontSize: 9, show: !many } } : { ...s };
    // Reference-line labels go to the right end, clear of the value axis.
    const ml = s.markLine as Obj | undefined;
    if (ml) {
      const right = (l: unknown) => (l && (l as Obj).show !== false ? { ...(l as Obj), position: 'insideEndTop', fontSize: 9 } : l);
      out.markLine = { ...ml, label: right(ml.label), data: arr(ml.data).map((d) => (d.label ? { ...d, label: right(d.label) } : d)) };
    }
    return out;
  });
  return o as EChartsCoreOption;
}
