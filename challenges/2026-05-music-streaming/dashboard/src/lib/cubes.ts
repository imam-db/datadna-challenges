// Filter cubes (ADR 0005, spec docs/specs/2026-05-filters.md).
// Each cube holds counts and sums keyed by user segment (c = home country, t = current tier,
// f = 1 when fraud-flagged) and its own keys. Filters select segments (and months); the app sums
// the selected cells and derives rates from the sums.
import type { DashboardData } from './types';
import type { FilterInput } from './filters';

export interface CubeData {
  cols: string[];
  rows: (string | number | null)[][];
}
export type Cell = Record<string, string | number | null>;

export type CubeName =
  | 'sessions_month' | 'sessions_tier' | 'sessions_hour' | 'sessions_weekday' | 'sessions_genre'
  | 'sessions_device' | 'mrr_month' | 'mrr_level' | 'users' | 'cohorts'
  | 'free_conv' | 'early_churn' | 'pre_churn' | 'migration' | 'upgrades_month' | 'free_months' | 'free_lever';

/** Which users a card looks at: the filters, plus whether flagged users count. */
export interface Selection {
  countries: string[];
  tiers: string[];
  dateRange: readonly string[] | null;
  /** 'all' = flagged and other users; 'genuine' = users without a fraud flag. */
  population: 'all' | 'genuine';
}

const decoded = new WeakMap<CubeData, Cell[]>();

/** The cube's rows as objects (decoded once per cube). */
export function cubeRows(cube: CubeData | undefined): Cell[] {
  if (!cube) return [];
  let rows = decoded.get(cube);
  if (!rows) {
    rows = cube.rows.map((r) => Object.fromEntries(cube.cols.map((c, i) => [c, r[i]])));
    decoded.set(cube, rows);
  }
  return rows;
}

export function hasCubes(data: DashboardData): boolean {
  return !!data.cubes?.sessions_month;
}

export function selectionFrom(state: FilterInput, data: DashboardData): Selection {
  return {
    countries: state.countries,
    tiers: state.tiers,
    dateRange: state.dateRange,
    population: data._population === 'genuine' ? 'genuine' : 'all',
  };
}

/**
 * Cells of a cube that the selection picks. `monthKey` names the column holding a month
 * (YYYY-MM) or quarter (YYYYQn); pass null for cubes or cards that ignore the date range.
 */
export function select(data: DashboardData, name: CubeName, sel: Selection, monthKey: string | null = null): Cell[] {
  const rows = cubeRows(data.cubes?.[name]);
  const { countries, tiers, dateRange, population } = sel;
  return rows.filter((r) => {
    if (countries.length && !countries.includes(String(r.c))) return false;
    if (tiers.length && !tiers.includes(String(r.t))) return false;
    if (population === 'genuine' && r.f === 1) return false;
    if (monthKey && dateRange) {
      const m = String(r[monthKey]);
      if (m < dateRange[0] || m > dateRange[1]) return false;
    }
    return true;
  });
}

const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);

/** Sum of each field over the cells. */
export function total<K extends string>(cells: Cell[], fields: readonly K[]): Record<K, number> {
  const out = Object.fromEntries(fields.map((f) => [f, 0])) as Record<K, number>;
  for (const c of cells) for (const f of fields) out[f] += num(c[f]);
  return out;
}

/** Cells grouped by `key`, with each field summed. Groups keep first-seen order. */
export function sumBy<K extends string>(cells: Cell[], key: string, fields: readonly K[]): Map<string, Record<K, number>> {
  const out = new Map<string, Record<K, number>>();
  for (const c of cells) {
    const k = String(c[key]);
    let acc = out.get(k);
    if (!acc) {
      acc = Object.fromEntries(fields.map((f) => [f, 0])) as Record<K, number>;
      out.set(k, acc);
    }
    for (const f of fields) acc[f] += num(c[f]);
  }
  return out;
}

/** a / b, or null when b is 0. */
export function ratio(a: number, b: number): number | null {
  return b ? a / b : null;
}

/** The selection's end month: the range end, or the last month in the data. */
export function endMonth(data: DashboardData, sel: Selection): string {
  return sel.dateRange?.[1] ?? String(data.cubes?._meta?.data_end ?? '').slice(0, 7);
}

/** MRR (and paying users) at the end of a month, from the mrr_level cube. */
export function mrrAt(data: DashboardData, sel: Selection, month: string): { mrr: number; paying: number } {
  const cells = select(data, 'mrr_level', { ...sel, dateRange: null }).filter((c) => c.month === month);
  return total(cells, ['mrr', 'paying'] as const);
}
