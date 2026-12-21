import { formatValue, type ValueFormat } from '../lib/formatters';
import { Sparkline, type Spark } from './Sparkline';

export interface Trend {
  direction: 'up' | 'down' | 'flat';
  label: string;
}

interface Props {
  label: string;
  value: number | string | undefined;
  format?: ValueFormat;
  caption?: string;
  trend?: Trend;
  /** ADR 0008: neutral for sizes and counts; good, warn or bad only when the finding judges the number. */
  tone?: 'neutral' | 'good' | 'warn' | 'bad';
  /** The same measure without filters, shown under the caption for comparison. */
  compare?: number;
  /** The measure over time (follows the filters), drawn as a sparkline under the value. */
  spark?: Spark;
}

const ARROW = { up: '↑', down: '↓', flat: '→' } as const;
const TONE_CLASS = { neutral: 'text-body', good: 'text-accent', warn: 'text-warn', bad: 'text-bad' } as const;
const TREND_COLOR = { up: 'text-accent', down: 'text-bad', flat: 'text-muted' } as const;

export function KpiTile({ label, value, format = 'raw', caption, trend, tone = 'neutral', compare, spark }: Props) {
  return (
    <div className="flex flex-col gap-1 rounded-xl border border-line bg-surface p-4" data-testid="kpi-tile">
      <span className="font-mono text-[10px] uppercase tracking-wider text-muted">{label}</span>
      <span className={`font-heading text-3xl leading-tight ${TONE_CLASS[tone]}`}>
        {formatValue(value, format)}
      </span>
      {spark && <Sparkline spark={spark} toneClass={TONE_CLASS[tone]} />}
      {trend && (
        <span className={`text-xs font-medium ${TREND_COLOR[trend.direction]}`}>
          <span aria-label={trend.direction}>{ARROW[trend.direction]}</span> {trend.label}
        </span>
      )}
      {caption && <span className="text-xs text-muted">{caption}</span>}
      {compare !== undefined && Number.isFinite(compare) && (
        <span className="font-mono text-[10px] text-muted/80" data-testid="kpi-compare">Without filters: {formatValue(compare, format)}</span>
      )}
    </div>
  );
}
