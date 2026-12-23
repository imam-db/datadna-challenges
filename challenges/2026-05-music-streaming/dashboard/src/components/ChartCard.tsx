import { useState, type ReactNode } from 'react';
import { EChart, type ChartClick } from './EChart';
import type { EChartsCoreOption } from '../charts/echarts';
import type { Mark } from '../lib/linked';
import { useData, useFilters } from '../store';
import { activeDimensions, type FilterDimension } from '../lib/filters';
import { chartTable, type ChartTable } from '../lib/chartTable';

const DIM_LABEL: Record<FilterDimension, string> = { country: 'country', tier: 'tier', dateRange: 'date range' };

export function WhyThisMatters({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  return (
    <span className="relative inline-flex">
      <button
        type="button"
        aria-label="About this chart"
        aria-expanded={open}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        className="flex h-4 w-4 items-center justify-center rounded-full border border-muted/60 font-mono text-[11px] leading-none text-muted hover:border-accent hover:text-accent focus:outline-none focus-visible:border-accent focus-visible:text-accent"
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
  /** Where each artist is drawn; links this chart to the others that show them (lib/linked.ts). */
  marks?: Mark[];
  note?: ReactNode;
  className?: string;
  /** The title states a finding about all users and all months. */
  headline?: boolean;
}

/** Warns that active filters do not apply to this card. */
function FilterNote({ supports }: { supports: FilterDimension[] }) {
  const { state } = useFilters();
  const unsupported = activeDimensions(state).filter((d) => !supports.includes(d));
  if (unsupported.length === 0) return null;
  return (
    <p className="mt-0.5 font-mono text-[11px] uppercase tracking-wider text-warn">
      Not filtered by {unsupported.map((d) => DIM_LABEL[d]).join(', ')}
    </p>
  );
}

/**
 * A title that states a finding describes all users and all months (docs/specs/2026-12-fold-and-filtered-titles.md).
 * When the chart follows a narrower selection, a short line says so; cards the filters do not reach keep their "Not filtered" note instead.
 */
function TitleScope({ supports }: { supports: FilterDimension[] }) {
  const { state } = useFilters();
  const data = useData();
  const narrowed = activeDimensions(state).some((d) => supports.includes(d)) || data._population === 'genuine';
  if (!narrowed) return null;
  return (
    <p className="mt-0.5 font-mono text-[11px] uppercase tracking-wider text-muted" data-testid="title-scope">
      Title: all users, all months; the chart follows your selection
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

/** The chart's numbers as a table (spec docs/specs/2026-05-chart-tables.md). */
function DataTable({ table, title, height }: { table: ChartTable; title: string; height: number }) {
  return (
    <div className="overflow-auto rounded-lg border border-line" style={{ maxHeight: height }}>
      <table className="w-full border-collapse text-xs">
        <caption className="sr-only">{title}</caption>
        <thead className="sticky top-0 bg-surface">
          <tr>
            {table.columns.map((c, i) => (
              <th key={i} scope="col" className={`border-b border-line px-2 py-1.5 font-mono text-[11px] font-normal uppercase tracking-wider text-muted ${i ? 'text-right' : 'text-left'}`}>
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((r, i) => (
            <tr key={i} className="border-b border-line/50 last:border-0">
              {r.map((v, j) =>
                j === 0 ? (
                  <th key={j} scope="row" className="px-2 py-1 text-left font-normal text-body">{v}</th>
                ) : (
                  <td key={j} className="px-2 py-1 text-right tabular-nums text-body">{v}</td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Chart frame: title, why-this-matters tooltip, filter-awareness note, table switch, and empty / missing / error states. */
export function ChartCard({ title, why, raw, rows, supports = [], height = 260, build, onClick, marks, note, className = '', headline = false }: Props) {
  const [asTable, setAsTable] = useState(false);
  let body: ReactNode;
  let table: ChartTable | null = null;
  const missing = raw === undefined || raw === null || (Array.isArray(raw) && raw.length === 0 && rows === undefined);
  if (missing) {
    body = <Placeholder height={height}>Data not available</Placeholder>;
  } else if (rows && rows.length === 0) {
    body = <Placeholder height={height}>No data for current filter selection</Placeholder>;
  } else {
    try {
      const option = build();
      table = chartTable(option);
      body = asTable && table
        ? <DataTable table={table} title={title} height={height} />
        : <EChart option={option} height={height} onClick={onClick} marks={marks} label={title} />;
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
    // min-w-0: a grid item may shrink below a wide table, which then scrolls inside the card.
    <section className={`min-w-0 rounded-xl border border-line bg-surface p-4 ${className}`} aria-label={title}>
      <header className="mb-2 flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-medium text-body">{title}</h3>
          {!missing && <FilterNote supports={supports} />}
          {!missing && headline && <TitleScope supports={supports} />}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {table && (
            <button
              type="button"
              aria-pressed={asTable}
              aria-label={asTable ? `Show ${title} as a chart` : `Show ${title} as a table`}
              onClick={() => setAsTable((v) => !v)}
              className="relative after:absolute after:-inset-2 rounded border border-line px-1.5 py-0.5 font-mono text-[11px] uppercase tracking-wider text-muted hover:border-accent hover:text-accent focus:outline-none focus-visible:border-accent focus-visible:text-accent"
            >
              {asTable ? 'Chart' : 'Table'}
            </button>
          )}
          <WhyThisMatters text={why} />
        </div>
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
export function Panel({ title, why, children, className = '', supports, headline = false }: { title: string; why?: string; children: ReactNode; className?: string; supports?: FilterDimension[]; headline?: boolean }) {
  return (
    <section className={`min-w-0 rounded-xl border border-line bg-surface p-4 ${className}`} aria-label={title}>
      <header className="mb-3 flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-medium text-body">{title}</h3>
          {supports && <FilterNote supports={supports} />}
          {headline && <TitleScope supports={supports ?? []} />}
        </div>
        {why && <WhyThisMatters text={why} />}
      </header>
      {children}
    </section>
  );
}
