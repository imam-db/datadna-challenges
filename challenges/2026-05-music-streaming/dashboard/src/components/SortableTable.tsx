import { useMemo, useState } from 'react';
import { formatValue, type ValueFormat } from '../lib/formatters';
import type { Row } from '../lib/filters';

export interface Column {
  key: string;
  label: string;
  format?: ValueFormat;
  align?: 'left' | 'right';
}

interface Props {
  columns: Column[];
  rows: Row[];
  defaultSort?: { key: string; dir: 'asc' | 'desc' };
  limit?: number;
  caption?: string;
}

function compare(a: unknown, b: unknown): number {
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  return String(a ?? '').localeCompare(String(b ?? ''));
}

export function SortableTable({ columns, rows, defaultSort, limit, caption }: Props) {
  const [sort, setSort] = useState(defaultSort ?? null);
  const sorted = useMemo(() => {
    const list = sort ? [...rows].sort((a, b) => compare(a[sort.key], b[sort.key]) * (sort.dir === 'asc' ? 1 : -1)) : rows;
    return limit ? list.slice(0, limit) : list;
  }, [rows, sort, limit]);

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead>
          <tr className="border-b border-line text-muted">
            {columns.map((c) => {
              const active = sort?.key === c.key;
              return (
                <th
                  key={c.key}
                  scope="col"
                  aria-sort={active ? (sort!.dir === 'asc' ? 'ascending' : 'descending') : 'none'}
                  className={`py-1.5 pr-3 font-mono text-[10px] font-normal uppercase tracking-wider ${c.align === 'right' ? 'text-right' : ''}`}
                >
                  <button
                    type="button"
                    onClick={() => setSort({ key: c.key, dir: active && sort!.dir === 'desc' ? 'asc' : 'desc' })}
                    className="uppercase hover:text-accent focus-visible:text-accent focus:outline-none"
                  >
                    {c.label}
                    {active ? (sort!.dir === 'asc' ? ' ↑' : ' ↓') : ''}
                  </button>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {sorted.map((row, i) => (
            <tr key={i} className="border-b border-line/50 last:border-0">
              {columns.map((c) => (
                <td key={c.key} className={`py-1.5 pr-3 ${c.align === 'right' ? 'text-right tabular-nums' : ''}`}>
                  {formatValue(row[c.key] ?? '—', c.format ?? 'raw')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
