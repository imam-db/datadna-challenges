import { useState, type ReactNode } from 'react';
import { EChart, type ChartClick } from './EChart';
import type { EChartsCoreOption } from '../charts/echarts';
import { useFilters } from '../store';
import { activeDimensions, type FilterDimension } from '../lib/filters';

const DIM_LABEL: Record<FilterDimension, string> = { country: 'country', tier: 'tier', dateRange: 'date range' };

export function WhyThisMatters({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  return (
    <span className="relative inline-flex">
      <button
        type="button"
        aria-label="Why this matters"
        aria-expanded={open}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        className="flex h-4 w-4 items-center justify-center rounded-full border border-muted/60 font-mono text-[10px] leading-none text-muted hover:border-accent hover:text-accent focus:outline-none focus-visible:border-accent focus-visible:text-accent"
      >
        i
      </button>
      {open && (
        <span
          role="tooltip"
          className="absolute right-0 top-6 z-30 w-64 rounded-md border border-line bg-[#101c16] p-3 text-xs leading-relaxed text-body shadow-xl"
        >
          {text}
        </span>
      )}
    </span>
  );
}

interface Props {
  title: string;
  why: string;
  /** Unfiltered dataset. Undefined/null shows "Data not available". */
  raw: unknown;
  /** Rows left after filtering. Empty shows "No data for current filter selection". */
  rows?: unknown[];
  /** Filter dimensions this chart responds to; other active filters trigger a "Not filtered" note. */
  supports?: FilterDimension[];
  height?: number;
  build: () => EChartsCoreOption;
  onClick?: (p: ChartClick) => void;
  note?: ReactNode;
  className?: string;
}

/** Warns that active filters do not apply to this card. */
function FilterNote({ supports }: { supports: FilterDimension[] }) {
  const { state } = useFilters();
  const unsupported = activeDimensions(state).filter((d) => !supports.includes(d));
  if (unsupported.length === 0) return null;
  return (
    <p className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-warn">
      Not filtered by {unsupported.map((d) => DIM_LABEL[d]).join(', ')}
    </p>
  );
}

function Placeholder({ children, height }: { children: ReactNode; height: number }) {
  return (
    <div className="flex items-center justify-center text-center text-sm text-muted" style={{ minHeight: height }}>
      {children}
    </div>
  );
}

/** Chart frame: title, why-this-matters tooltip, filter-awareness note, and empty / missing / error states. */
export function ChartCard({ title, why, raw, rows, supports = [], height = 260, build, onClick, note, className = '' }: Props) {
  let body: ReactNode;
  const missing = raw === undefined || raw === null || (Array.isArray(raw) && raw.length === 0 && rows === undefined);
  if (missing) {
    body = <Placeholder height={height}>Data not available</Placeholder>;
  } else if (rows && rows.length === 0) {
    body = <Placeholder height={height}>No data for current filter selection</Placeholder>;
  } else {
    try {
      body = <EChart option={build()} height={height} onClick={onClick} label={title} />;
    } catch (err) {
      console.error(`Chart "${title}" failed`, err);
      body = (
        <Placeholder height={height}>
          <span role="alert">This chart could not be drawn.</span>
        </Placeholder>
      );
    }
  }

  return (
    <section className={`rounded-xl border border-line bg-surface p-4 ${className}`} aria-label={title}>
      <header className="mb-2 flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-medium text-body">{title}</h3>
          {!missing && <FilterNote supports={supports} />}
        </div>
        <WhyThisMatters text={why} />
      </header>
      {body}
      {note && <div className="mt-2 text-xs leading-relaxed text-muted">{note}</div>}
    </section>
  );
}

/**
 * Same frame for non-chart content (tables, panels).
 * `supports`: filter dimensions the content responds to; when set, other active filters show a "Not filtered" note.
 * Leave it out for text that does not depend on the data selection.
 */
export function Panel({ title, why, children, className = '', supports }: { title: string; why?: string; children: ReactNode; className?: string; supports?: FilterDimension[] }) {
  return (
    <section className={`rounded-xl border border-line bg-surface p-4 ${className}`} aria-label={title}>
      <header className="mb-3 flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-medium text-body">{title}</h3>
          {supports && <FilterNote supports={supports} />}
        </div>
        {why && <WhyThisMatters text={why} />}
      </header>
      {children}
    </section>
  );
}
