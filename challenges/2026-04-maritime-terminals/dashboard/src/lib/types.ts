// Shape of src/generated/data.json, written by analysis/scripts/05_dashboard_data.py. Durations are in hours.

/** A 95% confidence interval, low to high. */
export type CI = [number, number];

export interface Item { title: string; text: string }

export interface Terminal {
  terminal: string; hub: string; movements: number; containers: number; hours: number; ci: CI;
  /** Where 95% of averages of this many movements fall by chance. */
  low: number; high: number;
  /** Averages of 2021–22 and 2023–24. */
  first: number; second: number;
}

export interface Group { factor: string; group: string; movements: number; hours: number; ci: CI; median: number; diff: number; diff_ci: CI }
export interface Window { from: string; to: string; movements: number; expected: number; low: number; high: number; hours: number; diff: number; diff_ci: CI; containers: number }

export interface DashboardData {
  meta: { period: string; footer: string };
  short: Item[]; findings: Item[]; recommendations_short: Item[]; recommendations: Item[]; method: Item[]; caveats: Item[];
  terminals: {
    overall: { movements: number; mean: number; sd: number; median: number; ci: CI; target: number; containers: number };
    gap: { hours: number; shuffled: number; as_big: number; p: number; slowest: string; fastest: string; slowest_hours: number; fastest_hours: number };
    /** Percent of shuffles by the gap between their slowest and fastest terminal, in steps of 5 hours. */
    gaps: { from: number; pct: number }[];
    /** Slowest first. */
    terminals: Terminal[];
    outside: string[];
    /** Sorted averages of the 50 terminals in 24 shuffles. */
    shuffled: number[][];
    repeat: { r: number; ci: CI };
    replay: { fast: string[]; promised: number; hours: number; ci: CI; slow_hours: number; slow_ci: CI; still: number };
    detect: { hours: number; pct: number };
    busy: { p: number; min: number; max: number; r: number; ci: CI; containers_r: number; containers_ci: CI };
    pairs: { count: number; outside: number; expected: number; p: number };
  };
  causes: {
    groups: Group[];
    tests: { factor: string; groups: number; share: number; p: number }[];
    smallest: { p: number; tests: number; chance: number; factor: string };
    model: { error: number; baseline: number; r2: number; columns: number };
    night: { hours: number; ci: CI };
    shape: { bins: { from: number; movements: number }[]; expected: number; p: number; under_24: number; over_30_days: number };
  };
  suez: {
    years: { year: number; movements: number; ci: CI; per_day: number; containers: number; per_movement: number; hours: number; hours_ci: CI }[];
    growth: { pct: number; ci: CI };
    months: { month: string; movements: number; expected: number; low: number; high: number; hours: number; hours_low: number; hours_high: number }[];
    outside_movements: string[]; outside_hours: string[]; month_p: number;
    windows: Record<'blockage' | 'after' | 'before', Window>;
    hubs: { hub: string; movements: number; expected: number; diff: number; diff_ci: CI }[];
    detect: { hours: number; movements_pct: number };
    cells: { count: number; outside: number; expected: number; p: number };
    weeks: { week: string; movements: number; hours: number }[];
    week_band: { expected: number; low: number; high: number; outside: string[]; p_low: number; p_high: number };
  };
  quality: Record<string, number>;
  outside: { set: string; count: number; outside: number; expected: number }[];
}
