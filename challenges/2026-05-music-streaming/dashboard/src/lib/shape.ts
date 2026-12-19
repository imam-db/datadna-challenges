/** Data-shaping helpers used by the tabs. Pure and tested. */
import type { Row } from './filters';
import type { GenreCountryOverindex, HourlyFraudRow, MrrCountryRow, RevenueCountryRow } from './types';

const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0);

export function topN<T extends Row>(rows: T[] | undefined, key: string, n: number): T[] {
  return [...(rows ?? [])].sort((a, b) => num(b[key]) - num(a[key])).slice(0, n);
}

export function lastN<T>(rows: T[] | undefined, n: number): T[] {
  return (rows ?? []).slice(-n);
}

export interface CountryMoney {
  country_code: string;
  country_name: string;
  total_mrr: number;
  mrr_share_pct: number;
  revenue_share_pct: number;
  paid_share_pct: number | null;
}

/** Joins MRR and session revenue by country. Paid share = paying users / users with sessions. */
export function mergeCountryRevenue(revenue: RevenueCountryRow[] | undefined, mrr: MrrCountryRow[] | undefined): CountryMoney[] {
  const byCode = new Map((revenue ?? []).map((r) => [r.country_code, r]));
  return (mrr ?? [])
    .map((m) => {
      const r = byCode.get(m.country_code);
      return {
        country_code: m.country_code,
        country_name: m.country_name,
        total_mrr: m.total_mrr,
        mrr_share_pct: m.mrr_share_pct,
        revenue_share_pct: r?.revenue_share_pct ?? 0,
        paid_share_pct: r && r.unique_users ? (m.paying_users / r.unique_users) * 100 : null,
      };
    })
    .sort((a, b) => b.total_mrr - a.total_mrr);
}

export interface OverindexCell extends Row {
  country_code: string;
  country_name: string;
  genre: string;
  value: number;
}

/** Flattens {country name: {genre: index}} into rows with a country code, so the global filter can apply. */
export function overindexRows(data: GenreCountryOverindex | undefined, countries: Row[] | undefined): OverindexCell[] {
  if (!data) return [];
  const codeByName = new Map((countries ?? []).map((c) => [String(c.country_name), String(c.country_code)]));
  const out: OverindexCell[] = [];
  for (const [country, genres] of Object.entries(data)) {
    for (const [genre, value] of Object.entries(genres)) {
      out.push({ country_code: codeByName.get(country) ?? country, country_name: country, genre, value });
    }
  }
  return out;
}

export interface SankeyData {
  nodes: { name: string }[];
  links: { source: string; target: string; value: number }[];
}

/** Tier-migration matrix to Sankey links. Drops the 'All' margins and same-tier events (no change of tier). */
export function migrationSankey(rows: Row[] | undefined): SankeyData {
  const links: SankeyData['links'] = [];
  const tiers = new Set<string>();
  for (const row of rows ?? []) {
    const from = String(row.from_tier);
    if (from === 'All') continue;
    for (const [to, value] of Object.entries(row)) {
      if (to === 'from_tier' || to === 'All' || to === from) continue;
      if (num(value) <= 0) continue;
      tiers.add(from).add(to);
      links.push({ source: `${from} (from)`, target: `${to} (to)`, value: num(value) });
    }
  }
  const nodes = [...tiers].flatMap((t) => [{ name: `${t} (from)` }, { name: `${t} (to)` }]);
  return { nodes, links };
}

export interface PlaylistGroup {
  group: 'Public' | 'Private';
  playlists: number;
  avg_plays: number;
  avg_listeners: number;
  avg_skip_rate: number;
}

/** Public vs private playlist averages. */
export function aggregatePlaylists(rows: Row[] | undefined): PlaylistGroup[] {
  return ([true, false] as const).map((isPublic) => {
    const g = (rows ?? []).filter((r) => (r.is_public === true) === isPublic);
    const avg = (k: string) => (g.length ? g.reduce((s, r) => s + num(r[k]), 0) / g.length : 0);
    return {
      group: isPublic ? 'Public' : 'Private',
      playlists: g.length,
      avg_plays: avg('plays'),
      avg_listeners: avg('unique_listeners'),
      avg_skip_rate: avg('skip_rate'),
    };
  });
}

/** Share of sessions from fraud users inside an hour window (inclusive). */
export function fraudShareInHours(rows: HourlyFraudRow[] | undefined, from: number, to: number) {
  const win = (rows ?? []).filter((r) => r.hour >= from && r.hour <= to);
  const total = win.reduce((s, r) => s + num(r.total), 0);
  const fraud = win.reduce((s, r) => s + num(r.fraud), 0);
  return { total, fraud, pct: total > 0 ? (fraud / total) * 100 : NaN };
}

/** value as an index against a baseline (baseline = 100). */
export function indexAgainst(baseline: number, value: number): number {
  return baseline ? (value / baseline) * 100 : NaN;
}

/** Tier series to draw: the selected tiers, or all when none are selected. */
export function visibleTiers(selected: string[], all: string[] = TIERS): string[] {
  return selected.length ? all.filter((t) => selected.includes(t)) : all;
}

export const TIERS = ['Free', 'Premium', 'Family'];
