import * as fc from 'fast-check';
import {
  aggregatePlaylists, fraudShareInHours, indexAgainst, lastN, mergeCountryRevenue, migrationSankey, overindexRows, topN, visibleTiers,
} from './shape';

describe('topN / lastN', () => {
  const rows = [{ k: 1 }, { k: 5 }, { k: 3 }];
  it('topN sorts descending and limits, without mutating', () => {
    expect(topN(rows, 'k', 2)).toEqual([{ k: 5 }, { k: 3 }]);
    expect(rows[0].k).toBe(1);
  });
  it('lastN takes the tail and tolerates undefined', () => {
    expect(lastN([1, 2, 3, 4], 2)).toEqual([3, 4]);
    expect(lastN(undefined, 3)).toEqual([]);
  });
  it('property: topN is sorted descending and at most n long', () => {
    fc.assert(fc.property(fc.array(fc.record({ k: fc.integer() })), fc.integer({ min: 0, max: 10 }), (arr, n) => {
      const out = topN(arr, 'k', n);
      expect(out.length).toBeLessThanOrEqual(n);
      for (let i = 1; i < out.length; i++) expect(out[i - 1].k).toBeGreaterThanOrEqual(out[i].k);
    }));
  });
});

describe('mergeCountryRevenue', () => {
  it('joins by country code, sorts by MRR and derives paid share', () => {
    const out = mergeCountryRevenue(
      [{ country_code: 'FR', country_name: 'France', total_revenue: 1, unique_users: 100, revenue_share_pct: 13.8, arpu: 0.1 }],
      [
        { country_code: 'CA', country_name: 'Canada', total_mrr: 1169, paying_users: 90, mrr_share_pct: 14.4 },
        { country_code: 'FR', country_name: 'France', total_mrr: 954, paying_users: 75, mrr_share_pct: 11.7 },
      ],
    );
    expect(out.map((c) => c.country_code)).toEqual(['CA', 'FR']);
    expect(out[1].paid_share_pct).toBe(75);
    expect(out[1].revenue_share_pct).toBe(13.8);
    expect(out[0].paid_share_pct).toBeNull(); // no session data for CA in this fixture
  });
  it('returns an empty list without data', () => expect(mergeCountryRevenue(undefined, undefined)).toEqual([]));
});

describe('overindexRows', () => {
  it('flattens to rows and attaches country codes so filters apply', () => {
    const rows = overindexRows({ France: { Pop: 1.2, Rock: 0.8 } }, [{ country_name: 'France', country_code: 'FR' }]);
    expect(rows).toEqual([
      { country_code: 'FR', country_name: 'France', genre: 'Pop', value: 1.2 },
      { country_code: 'FR', country_name: 'France', genre: 'Rock', value: 0.8 },
    ]);
  });
  it('falls back to the name when no code is known and handles missing data', () => {
    expect(overindexRows({ Nowhere: { Pop: 1 } }, [])[0].country_code).toBe('Nowhere');
    expect(overindexRows(undefined, [])).toEqual([]);
  });
});

describe('migrationSankey', () => {
  const matrix = [
    { from_tier: 'Family', Family: 148, Free: 130, Premium: 96, All: 374 },
    { from_tier: 'Free', Family: 295, Free: 621, Premium: 574, All: 1490 },
    { from_tier: 'All', Family: 1, Free: 1, Premium: 1, All: 3 },
  ];
  it('drops the All margins and same-tier events, and separates from/to nodes', () => {
    const { nodes, links } = migrationSankey(matrix);
    expect(links).toHaveLength(4);
    expect(links).toContainEqual({ source: 'Free (from)', target: 'Premium (to)', value: 574 });
    expect(links.every((l) => l.source.replace(' (from)', '') !== l.target.replace(' (to)', ''))).toBe(true);
    expect(nodes.some((n) => n.name === 'All (from)')).toBe(false);
  });
  it('returns nothing for missing data', () => expect(migrationSankey(undefined)).toEqual({ nodes: [], links: [] }));
});

describe('aggregatePlaylists', () => {
  it('averages public and private separately', () => {
    const out = aggregatePlaylists([
      { is_public: true, plays: 100, unique_listeners: 10, skip_rate: 0.1 },
      { is_public: true, plays: 300, unique_listeners: 30, skip_rate: 0.3 },
      { is_public: false, plays: 50, unique_listeners: 5, skip_rate: 0.2 },
    ]);
    expect(out[0]).toMatchObject({ group: 'Public', playlists: 2, avg_plays: 200, avg_listeners: 20 });
    expect(out[0].avg_skip_rate).toBeCloseTo(0.2);
    expect(out[1]).toMatchObject({ group: 'Private', playlists: 1, avg_plays: 50 });
  });
  it('gives zeros for no playlists', () => expect(aggregatePlaylists([])[0].avg_plays).toBe(0));
});

describe('fraudShareInHours', () => {
  const rows = [2, 3, 4, 5, 6].map((hour) => ({ hour, non_fraud: 10, fraud: hour >= 3 && hour <= 5 ? 90 : 10, total: 0, fraud_pct: 0 }))
    .map((r) => ({ ...r, total: r.non_fraud + r.fraud }));
  it('sums an inclusive hour window', () => {
    const w = fraudShareInHours(rows, 3, 5);
    expect(w).toMatchObject({ total: 300, fraud: 270 });
    expect(w.pct).toBeCloseTo(90);
  });
  it('is NaN with no rows', () => expect(fraudShareInHours([], 3, 5).pct).toBeNaN());
});

describe('indexAgainst / visibleTiers', () => {
  it('indexes against a baseline of 100', () => {
    expect(indexAgainst(50, 100)).toBe(200);
    expect(indexAgainst(0, 5)).toBeNaN();
  });
  it('visibleTiers returns all when none selected, else the selection in canonical order', () => {
    expect(visibleTiers([])).toEqual(['Free', 'Premium', 'Family']);
    expect(visibleTiers(['Family', 'Free'])).toEqual(['Free', 'Family']);
  });
});
