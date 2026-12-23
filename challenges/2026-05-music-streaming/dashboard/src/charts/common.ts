import { COLORS } from './echarts';
import { formatCurrency, formatCompactNumber, formatPercent } from '../lib/formatters';

// right: room for the last value-axis label of horizontal bar charts, which ECharts centres on the edge.
export const GRID = { left: 8, right: 28, top: 28, bottom: 8, containLabel: true };

export const fmtCurrency0 = (v: number) => formatCurrency(v, { precision: 0 });
export const fmtCompact = (v: number) => formatCompactNumber(v);
export const fmtPct0 = (v: number) => formatPercent(v, { inputRange: '0-100', precision: 0 });
export const fmtPct1 = (v: number) => formatPercent(v, { inputRange: '0-100', precision: 1 });

/** Escapes text for ECharts HTML tooltips. */
export function esc(s: unknown): string {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

/** Tooltip row helper: "label  value". */
export function tipRows(title: string, rows: [string, string][]): string {
  return `<div style="font-weight:600;margin-bottom:4px">${esc(title)}</div>` +
    rows.map(([k, v]) => `<div style="display:flex;justify-content:space-between;gap:16px"><span style="color:${COLORS.muted}">${esc(k)}</span><span>${esc(v)}</span></div>`).join('');
}

/** Tick label for year-month axes: show only January as "2021", others blank-ish. */
/** Value formatter for series whose numbers are already percentages (0–100); also read by the table view. */
export const pctValue = (v: unknown) => (typeof v === 'number' ? `${v.toFixed(1)}%` : String(v));
export const yearTick = (v: string) => (v.endsWith('-01') ? v.slice(0, 4) : '');

// One meaning per colour (ADR 0010): blue is what the title is about, grey what it is compared with, red only the
// accounts flagged as fraud and the money lost with them.
export const SUBJECT = COLORS.blue;
export const CONTEXT = COLORS.slate;
/** A darker grey, for a second comparison next to the first in the same bars. */
export const CONTEXT_DARK = '#56646b';
/** The three tiers: categories without an order. */
export const TIER_COLOR: Record<string, string> = { Free: COLORS.slate, Premium: COLORS.blue, Family: COLORS.purple };

/** Dims a bar when a selection exists and this value is not selected. */
export function dimStyle(selected: string[], value: string, color: string) {
  const dim = selected.length > 0 && !selected.includes(value);
  return { color, opacity: dim ? 0.25 : 1 };
}
