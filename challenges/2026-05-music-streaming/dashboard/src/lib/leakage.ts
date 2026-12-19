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
