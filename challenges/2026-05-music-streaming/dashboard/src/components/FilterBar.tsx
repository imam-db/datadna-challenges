import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useData, useFilters } from '../store';
import { computeChipCount } from '../lib/filters';
import { TIERS } from '../lib/shape';

interface Option { value: string; label: string }

function MultiSelect({ label, options, selected, onToggle }: { label: string; options: Option[]; selected: string[]; onToggle: (v: string) => void }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    // Escape closes the menu wherever focus is (e.g. on a checkbox inside it).
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);
  return (
    <div ref={box} className="relative">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
        className="rounded-md border border-line bg-surface px-3 py-1.5 text-xs text-body hover:border-accent focus:outline-none focus-visible:border-accent"
      >
        {label}
        {selected.length > 0 && <span className="ml-1.5 font-mono text-accent">{selected.length}</span>}
        <span className="ml-2 text-muted" aria-hidden>▾</span>
      </button>
      {open && (
        <ul role="listbox" aria-label={label} aria-multiselectable className="absolute left-0 top-9 z-40 max-h-64 w-52 overflow-auto rounded-md border border-line bg-[#101c16] p-1 shadow-xl">
          {options.map((o) => (
            <li key={o.value} role="option" aria-selected={selected.includes(o.value)}>
              <label className="flex cursor-pointer items-center gap-2 rounded px-2 py-1 text-xs hover:bg-line">
                <input type="checkbox" checked={selected.includes(o.value)} onChange={() => onToggle(o.value)} className="accent-[#39ff8f]" />
                {o.label}
              </label>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function FilterBar({ extra }: { extra?: ReactNode } = {}) {
  const data = useData();
  const { state, actions } = useFilters();

  const countries: Option[] = (data.engagement_by_country ?? data.revenue_by_country ?? []).map((r) => ({
    value: String(r.country_code),
    label: String(r.country_name ?? r.country_code),
  }));
  const countryName = new Map(countries.map((c) => [c.value, c.label]));
  const months = (data.mrr_decomposition ?? []).map((r) => r.year_month);
  const first = months[0];
  const last = months[months.length - 1];
  const [from, to] = state.dateRange ?? ['', ''];
  const chips = computeChipCount(state);

  const setRange = (nextFrom: string, nextTo: string) => {
    if (!nextFrom && !nextTo) return actions.clearDateRange();
    actions.setDateRange(nextFrom || first, nextTo || last);
  };

  return (
    <div className="z-30 border-b md:sticky md:top-0 border-line bg-background/95 backdrop-blur" role="search" aria-label="Global filters">
      <div className="mx-auto flex max-w-[1560px] flex-wrap items-center gap-x-3 gap-y-2 px-6 py-2.5">
        <span className="font-mono text-[11px] uppercase tracking-wider text-muted">Filters</span>
        <MultiSelect label="Country" options={countries} selected={state.countries} onToggle={actions.toggleCountry} />
        <MultiSelect label="Tier" options={TIERS.map((t) => ({ value: t, label: t }))} selected={state.tiers} onToggle={actions.toggleTier} />
        {months.length > 0 && (
          <div className="flex items-center gap-1.5 text-xs text-muted">
            <label>
              <span className="sr-only">From month</span>
              <select aria-label="From month" value={from} onChange={(e) => setRange(e.target.value, to)} className="rounded-md border border-line bg-surface px-2 py-1.5 text-body">
                <option value="">From</option>
                {months.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </label>
            <span aria-hidden>→</span>
            <label>
              <span className="sr-only">To month</span>
              <select aria-label="To month" value={to} onChange={(e) => setRange(from, e.target.value)} className="rounded-md border border-line bg-surface px-2 py-1.5 text-body">
                <option value="">To</option>
                {months.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </label>
          </div>
        )}
        {extra}
        <ul className="flex flex-wrap items-center gap-1.5" aria-label="Active filters">
          {state.countries.map((c) => (
            <Chip key={`c-${c}`} text={countryName.get(c) ?? c} onRemove={() => actions.toggleCountry(c)} />
          ))}
          {state.tiers.map((t) => (
            <Chip key={`t-${t}`} text={t} onRemove={() => actions.toggleTier(t)} />
          ))}
          {state.dateRange && <Chip text={`${state.dateRange[0]} → ${state.dateRange[1]}`} onRemove={actions.clearDateRange} />}
        </ul>
        <button
          type="button"
          onClick={actions.reset}
          disabled={chips === 0}
          className="ml-auto rounded-md border border-line px-3 py-1.5 text-xs text-muted enabled:hover:border-accent enabled:hover:text-accent disabled:opacity-40"
        >
          Reset filters
        </button>
      </div>
    </div>
  );
}

function Chip({ text, onRemove }: { text: string; onRemove: () => void }) {
  return (
    <li data-testid="filter-chip" className="flex items-center gap-1 rounded-full border border-accent/40 bg-accent/10 py-0.5 pl-2.5 pr-1 text-xs text-accent">
      {text}
      <button type="button" aria-label={`Remove filter ${text}`} onClick={onRemove} className="flex h-4 w-4 items-center justify-center rounded-full hover:bg-accent/20">
        ×
      </button>
    </li>
  );
}
