import { describe, expect, it } from 'vitest';
import * as fc from 'fast-check';
import { flaggedShareOf, trackLeakage } from './leakage';
import generated from '../generated/data.json';
import type { DashboardData } from './types';

const ALL = [
  { track_id: 1, title: 'A', artist_name: 'X', plays: 1000, unique_listeners: 20 },
  { track_id: 2, title: 'B', artist_name: 'Y', plays: 400, unique_listeners: 200 },
  { track_id: 3, title: 'C', artist_name: 'Z', plays: 700, unique_listeners: 50 },
];
const GENUINE = [
  { track_id: 1, plays: 10 },
  { track_id: 2, plays: 300 },
];

describe('trackLeakage', () => {
  it('sorts by plays and splits each track into flagged and other plays', () => {
    const leaks = trackLeakage(ALL, GENUINE, 2);
    expect(leaks.map((l) => l.title)).toEqual(['A', 'C']);
    expect(leaks[0]).toMatchObject({ plays: 1000, otherPlays: 10, flaggedPlays: 990, flaggedPct: 99 });
    expect(leaks[1]).toMatchObject({ otherPlays: 0, flaggedPlays: 700, flaggedPct: 100 }); // no unflagged plays at all
  });

  it('is empty without the non-fraud set', () => {
    expect(trackLeakage(ALL, undefined)).toEqual([]);
  });

  it('never gives negative or more-than-total flagged plays', () => {
    fc.assert(
      fc.property(fc.array(fc.record({ id: fc.integer({ min: 1, max: 20 }), all: fc.nat(5000), other: fc.nat(6000) }), { maxLength: 30 }), (rows) => {
        const all = rows.map((r) => ({ track_id: r.id, plays: r.all }));
        const genuine = rows.map((r) => ({ track_id: r.id, plays: r.other }));
        for (const l of trackLeakage(all, genuine, 50)) {
          expect(l.flaggedPlays).toBeGreaterThanOrEqual(0);
          expect(l.flaggedPlays + l.otherPlays).toBe(l.plays);
          expect(l.flaggedPct).toBeLessThanOrEqual(100);
        }
      }),
    );
  });

  it('gives the share of flagged plays across tracks', () => {
    expect(flaggedShareOf(trackLeakage(ALL, GENUINE, 3))).toBeCloseTo(((990 + 700 + 100) / 2100) * 100);
    expect(flaggedShareOf([])).toBeNull();
  });

  it('matches the findings on the committed data', () => {
    const data = generated as unknown as DashboardData;
    const top = trackLeakage(data.track_performance, data.non_fraud?.track_performance, 20);
    expect(top[0]).toMatchObject({ title: 'Always Be My Baby', plays: 2893, otherPlays: 34 });
    expect(flaggedShareOf(top)!.toFixed(1)).toBe('76.5');
  });
});
