// Royalty leakage: how much of each top track's listening comes from fraud-flagged accounts.
// Royalties are paid per play, so flagged plays are royalties paid on flagged listening.
// Flagged plays = plays by all users minus plays by users without a flag (data.non_fraud).
import type { Row } from './filters';

export interface TrackLeak {
  title: string;
  artist: string;
  plays: number;
  flaggedPlays: number;
  otherPlays: number;
  listeners: number;
  /** Share of plays from flagged accounts, 0–100. */
  flaggedPct: number;
}

const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);

/** The `top` most-played tracks (all users), each split into flagged and other plays. */
export function trackLeakage(all: Row[] | undefined, genuine: Row[] | undefined, top = 15): TrackLeak[] {
  if (!all?.length || !genuine) return [];
  const otherById = new Map(genuine.map((r) => [r.track_id, num(r.plays)]));
  return [...all]
    .sort((a, b) => num(b.plays) - num(a.plays))
    .slice(0, top)
    .map((r) => {
      const plays = num(r.plays);
      const otherPlays = Math.min(plays, otherById.get(r.track_id) ?? 0);
      const flaggedPlays = plays - otherPlays;
      return {
        title: String(r.title ?? r.track_id),
        artist: String(r.artist_name ?? ''),
        plays,
        flaggedPlays,
        otherPlays,
        listeners: num(r.unique_listeners),
        flaggedPct: plays ? (flaggedPlays / plays) * 100 : 0,
      };
    });
}

/** Share of plays (0–100) from flagged accounts across the given tracks. */
export function flaggedShareOf(leaks: TrackLeak[]): number | null {
  const plays = leaks.reduce((s, l) => s + l.plays, 0);
  return plays ? (leaks.reduce((s, l) => s + l.flaggedPlays, 0) / plays) * 100 : null;
}

export interface ArtistLeak {
  artist: string;
  genre: string;
  revenue: number;
  flaggedRevenue: number;
  otherRevenue: number;
  plays: number;
  /** Share of revenue from flagged accounts, 0–100. */
  flaggedPct: number;
}

/**
 * Every artist's session revenue (the royalty base) split into flagged and other, highest revenue first.
 * Flagged revenue = revenue from all users minus revenue from users without a flag.
 */
export function artistLeakage(all: Row[] | undefined, genuine: Row[] | undefined): ArtistLeak[] {
  if (!all?.length || !genuine) return [];
  const otherById = new Map(genuine.map((r) => [r.artist_id, num(r.total_revenue)]));
  return all
    .map((r) => {
      const revenue = num(r.total_revenue);
      const otherRevenue = Math.min(revenue, otherById.get(r.artist_id) ?? 0);
      const flaggedRevenue = revenue - otherRevenue;
      return {
        artist: String(r.artist_name ?? r.artist_id),
        genre: String(r.genre ?? ''),
        revenue,
        flaggedRevenue,
        otherRevenue,
        plays: num(r.plays),
        flaggedPct: revenue ? (flaggedRevenue / revenue) * 100 : 0,
      };
    })
    .sort((a, b) => b.revenue - a.revenue || a.artist.localeCompare(b.artist));
}

export interface ArtistLeakSummary {
  artists: number;
  /** Artists with more than half / more than 90% of their revenue from flagged accounts. */
  overHalf: number;
  overNinety: number;
  /** Flagged share (0–100) of all revenue, and of the `top` highest-earning artists' revenue. */
  allShare: number | null;
  topShare: number | null;
  top: number;
}

export function artistLeakSummary(leaks: ArtistLeak[], top = 20): ArtistLeakSummary {
  const share = (ls: ArtistLeak[]) => {
    const rev = ls.reduce((s, l) => s + l.revenue, 0);
    return rev ? (ls.reduce((s, l) => s + l.flaggedRevenue, 0) / rev) * 100 : null;
  };
  return {
    artists: leaks.length,
    overHalf: leaks.filter((l) => l.flaggedPct > 50).length,
    overNinety: leaks.filter((l) => l.flaggedPct > 90).length,
    allShare: share(leaks),
    topShare: share(leaks.slice(0, top)),
    top,
  };
}
