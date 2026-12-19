import { describe, expect, it } from 'vitest';
import * as fc from 'fast-check';
import { artistLeakSummary, artistLeakage, flaggedShareOf, trackLeakage } from './leakage';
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

describe('artistLeakage', () => {
  const ALL_A = [
    { artist_id: 1, artist_name: 'X', genre: 'Pop', plays: 100, total_revenue: 10 },
    { artist_id: 2, artist_name: 'Y', genre: 'Jazz', plays: 50, total_revenue: 4 },
    { artist_id: 3, artist_name: 'Z', genre: 'Rock', plays: 80, total_revenue: 6 },
  ];
  const GEN_A = [
    { artist_id: 1, total_revenue: 1 },
    { artist_id: 2, total_revenue: 3 },
  ];

  it('splits each artist, highest revenue first, an artist with no genuine row is all flagged', () => {
    const l = artistLeakage(ALL_A, GEN_A);
    expect(l.map((x) => x.artist)).toEqual(['X', 'Z', 'Y']);
    expect(l[0]).toMatchObject({ flaggedRevenue: 9, otherRevenue: 1, flaggedPct: 90 });
    expect(l[1]).toMatchObject({ flaggedRevenue: 6, otherRevenue: 0, flaggedPct: 100 });
    const s = artistLeakSummary(l, 2);
    expect(s).toMatchObject({ artists: 3, overHalf: 2, overNinety: 1 });
    expect(s.topShare).toBeCloseTo(93.75, 6); // (9 + 6) / (10 + 6)
    expect(s.allShare).toBeCloseTo(80, 6); // 16 / 20
  });

  it('is empty without the non-fraud set', () => {
    expect(artistLeakage(ALL_A, undefined)).toEqual([]);
    expect(artistLeakSummary([]).allShare).toBeNull();
  });

  it('flagged and other revenue always add up to the revenue (property)', () => {
    const row = fc.record({ artist_id: fc.integer({ min: 1, max: 30 }), total_revenue: fc.double({ min: 0, max: 100, noNaN: true }) });
    fc.assert(fc.property(fc.uniqueArray(row, { selector: (r) => r.artist_id }), fc.array(row), (all, gen) => {
      for (const l of artistLeakage(all, gen)) {
        expect(l.flaggedRevenue + l.otherRevenue).toBeCloseTo(l.revenue, 9);
        expect(l.flaggedRevenue).toBeGreaterThanOrEqual(0);
      }
    }));
  });

  it('on the generated data: 67.7% of all revenue, 81.2% of the top 20 artists, 255 of 377 over half', () => {
    const data = generated as unknown as DashboardData;
    const l = artistLeakage(data.artist_performance, data.non_fraud?.artist_performance);
    const s = artistLeakSummary(l, 20);
    expect(s.artists).toBe(377);
    expect(s.allShare!.toFixed(1)).toBe('67.7');
    expect(s.topShare!.toFixed(1)).toBe('81.2');
    expect(s.overHalf).toBe(255);
    expect(s.overNinety).toBe(30);
  });
});
