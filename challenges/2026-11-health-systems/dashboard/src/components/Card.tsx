import { useState, type ReactNode } from 'react';
import { EChart } from './EChart';
import { Sparkline, type Spark } from './Sparkline';
import { linked } from '../lib/linked';
import { page } from '../lib/page';
import type { Cell, View } from '../lib/views';

const fmt = (c: Cell) => (c === null ? '–' : typeof c === 'number' ? c.toLocaleString('en-GB', { maximumFractionDigits: 2 }) : c);

/** A link to the page of something the charts show; pointing at it marks it there. Plain text when it has no page. */
export function NameLink({ name, children }: { name: string; children?: ReactNode }) {
  if (!page.href) return <>{children ?? name}</>;
  return (
    <a
      className="text-body underline decoration-line underline-offset-2 hover:text-accent" href={page.href(name)}
      onMouseEnter={() => linked.show(name)} onMouseLeave={() => linked.show(null)} onFocus={() => linked.show(name)} onBlur={() => linked.show(null)}
    >
      {children ?? name}
    </a>
  );
}

/** `names`: first cells that have a page of their own become links to it. */
export function DataTable({ columns, rows, caption, names }: { columns: string[]; rows: Cell[][]; caption: string; names?: string[] }) {
  return (
    <div className="max-h-[420px] overflow-auto">
      <table className="w-full text-left text-xs">
        <caption className="sr-only">{caption}</caption>
        <thead className="sticky top-0 bg-surface">
          <tr>{columns.map((c) => <th key={c} scope="col" className="border-b border-line px-2 py-1.5 font-medium text-muted">{c}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-line/60">
              {r.map((c, j) => <td key={j} className={`px-2 py-1 ${typeof c === 'number' ? 'text-right font-mono' : ''}`}>{j === 0 && names?.includes(String(c)) ? <NameLink name={String(c)} /> : fmt(c)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** A chart with its title, what it shows, how it was measured, and a switch to the same numbers as a table. */
export function ChartCard({ title, why, how, view, height = 280, className = '' }: { title: string; why: ReactNode; how: string; view: View; height?: number; className?: string }) {
  const [asTable, setAsTable] = useState(false);
  // Without a mouse the first tap shows the numbers, so it must not leave the page: offer the link instead.
  const [tapped, setTapped] = useState<string | null>(null);
  const open = (name: string) => {
    if (!page.href) return;
    if (window.matchMedia?.('(hover: none)').matches) setTapped(name);
    else window.location.hash = page.href(name);
  };
  return (
    <section className={`flex flex-col rounded-xl border border-line bg-surface p-4 ${className}`} data-testid="chart-card">
      <div className="mb-1 flex items-start justify-between gap-3">
        <h3 className="text-sm font-medium text-body">{title}</h3>
        <button
          type="button" aria-pressed={asTable} onClick={() => setAsTable((v) => !v)}
          className="relative after:absolute after:-inset-2 shrink-0 rounded border border-line px-2 py-0.5 font-mono text-[11px] uppercase tracking-wider text-muted hover:border-accent hover:text-accent"
        >
          {asTable ? 'Chart' : 'Table'}
        </button>
      </div>
      <p className="mb-3 text-xs leading-relaxed text-muted">{why}</p>
      <div className="flex-1">
        {asTable ? <DataTable caption={title} columns={view.table.columns} rows={view.table.rows} names={view.marks?.map((m) => m.name)} /> : <EChart option={view.option} height={height} label={title} marks={view.marks} onOpen={open} />}
      </div>
      {tapped && !asTable && <p className="mt-2 text-sm"><NameLink name={tapped}>Open {tapped} →</NameLink></p>}
      <p className="mt-2 font-mono text-[11px] leading-relaxed text-muted">{how}{view.marks && (page.href ? ` Select a ${page.noun} to open it.` : ` Point at a ${page.noun} to find it in the other charts.`)}</p>
    </section>
  );
}

/** ADR 0008: colour is a judgement. Neutral for sizes and counts; good, warn or bad only when the finding says so. */
export type Tone = 'neutral' | 'good' | 'warn' | 'bad';
export const TONE_CLASS: Record<Tone, string> = { neutral: 'text-body', good: 'text-accent', warn: 'text-warn', bad: 'text-bad' };

export function Kpi({ label, value, caption, tone = 'neutral', spark }: { label: string; value: string; caption: string; tone?: Tone; spark?: Spark }) {
  const color = TONE_CLASS[tone];
  return (
    <div className="flex flex-col gap-1 rounded-xl border border-line bg-surface p-4" data-testid="kpi-tile">
      <span className="font-mono text-[11px] uppercase tracking-wider text-muted">{label}</span>
      <span className={`font-heading text-3xl leading-tight ${color}`}>{value}</span>
      {spark && <Sparkline spark={spark} toneClass={color} />}
      <span className="text-xs text-muted">{caption}</span>
    </div>
  );
}
