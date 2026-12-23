/**
 * A word-sized line (Tufte's sparkline) under a KPI: the measure's path over time, no axis, the last point marked
 * in the tile's tone. Spec: docs/specs/2026-12-sparklines-panels-intervals.md.
 */
export interface Spark {
  values: (number | null | undefined)[];
  /** One label per value, e.g. '2024 Q1'; the first and last name the period in the accessible label. */
  labels: string[];
  unit?: string;
  digits?: number;
}

const W = 120;
const H = 28;
const P = 3;

export function sparkLabel(spark: Spark): string | null {
  const pts = points(spark);
  if (pts.length < 2) return null;
  const d = spark.digits ?? 1;
  const f = (v: number) => `${v.toLocaleString('en-GB', { minimumFractionDigits: d, maximumFractionDigits: d })}${spark.unit ?? ''}`;
  const [fi, fv] = pts[0];
  const [li, lv] = pts[pts.length - 1];
  return `Trend: ${f(fv)} in ${spark.labels[fi]} to ${f(lv)} in ${spark.labels[li]}`;
}

function points(spark: Spark): [number, number][] {
  return spark.values.flatMap((v, i) => (typeof v === 'number' && Number.isFinite(v) ? [[i, v] as [number, number]] : []));
}

export function Sparkline({ spark, toneClass }: { spark: Spark; toneClass: string }) {
  const pts = points(spark);
  const label = sparkLabel(spark);
  if (!label) return null;
  const ys = pts.map((p) => p[1]);
  const lo = Math.min(...ys);
  const hi = Math.max(...ys);
  const n = Math.max(spark.values.length - 1, 1);
  const x = (i: number) => P + (i / n) * (W - 2 * P);
  const y = (v: number) => (hi === lo ? H / 2 : H - P - ((v - lo) / (hi - lo)) * (H - 2 * P));
  const line = pts.map(([i, v]) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  const [li, lv] = pts[pts.length - 1];
  return (
    <svg role="img" aria-label={label} data-testid="sparkline" viewBox={`0 0 ${W} ${H}`} width={W} height={H} className="my-0.5 overflow-visible">
      <title>{label}</title>
      <polyline points={line} fill="none" stroke="currentColor" strokeWidth={1.25} strokeLinejoin="round" strokeLinecap="round" className="text-muted" />
      <circle cx={x(li)} cy={y(lv)} r={2.5} fill="currentColor" className={toneClass} />
    </svg>
  );
}
