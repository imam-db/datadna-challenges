// Filter cubes (spec docs/specs/2026-05-filters.md): with no filter the cube views must give the
// numbers of the fixed tables; with filters they must split those numbers without losing any.
import { describe, expect, it } from 'vitest';
import * as fc from 'fast-check';
import raw from '../generated/data.json';
import type { DashboardData } from './types';
import { cubeRows, select, total, type Selection } from './cubes';
import { dataForPopulation } from './population';
import {
  cancellations, churnByEngagement, cohortRows, countryMoney, deviceFraud, engagementByTier, fraudRates, freeConversion, freeMonths, genreRows,
  hourlyFraud, hourlyRows, kpis, ltvRows, migrationMatrix, mrrRows, preChurn, revenueByTier, scorecardValues, tierMix, upgradeBatch, upgradesByKind, weekdayRows,
} from './views';

const data = raw as unknown as DashboardData;
const none: Selection = { countries: [], tiers: [], dateRange: null, population: 'all' };
const h = data.headline_numbers!;
const close = (a: number, b: number, eps = 0.011) => expect(Math.abs(a - b)).toBeLessThanOrEqual(eps);
const COUNTRIES = [...new Set(cubeRows(data.cubes?.users).map((r) => String(r.c)))];
const TIERS = ['Free', 'Premium', 'Family'];

describe('cube views without filters match the fixed tables', () => {
  it('KPIs', () => {
    const k = kpis(data, none)!;
    close(k.mrr, h.latest_total_mrr_usd!);
    close(k.revenuePerUser!, h.arpu_session_revenue_usd!, 0.006);
    close(k.hours, h.total_listening_hours!, 0.06);
    close(k.skipPct!, h.skip_rate_pct!, 0.051);
    expect(k.allUsers).toBe(h.total_users);
    expect(k.flaggedUsers).toBe(data.fraud_impact!.fraud_users);
    close(k.flaggedMrr, data.fraud_impact!.fraud_current_mrr, 0.51);
  });

  it('MRR changes per month', () => {
    const rows = mrrRows(data, none)!;
    const fixed = new Map(data.mrr_decomposition!.map((r) => [r.year_month, r]));
    for (const r of rows) {
      const f = fixed.get(r.year_month);
      if (!f) continue;
      close(r.net_new, f.net_new);
      close(r.churned, f.churned);
      close(r.net_change, f.net_change);
    }
    close(rows[rows.length - 1].cumulative_mrr, h.latest_total_mrr_usd!);
  });

  it('revenue by tier, engagement by tier, hours, weekdays, genres', () => {
    for (const r of revenueByTier(data, none)!) {
      const f = data.revenue_by_tier!.find((t) => t.subscription_tier === r.subscription_tier)!;
      expect(r.sessions).toBe(f.sessions);
      expect(r.unique_users).toBe(f.unique_users);
      close(r.arpu, f.arpu, 0.0001);
    }
    for (const r of engagementByTier(data, none)!) {
      const f = data.engagement_by_tier!.find((t) => t.subscription_tier === r.subscription_tier)!;
      close(Number(r.sessions_per_user), Number(f.sessions_per_user), 0.06);
    }
    for (const r of hourlyRows(data, none)!) {
      expect(r.sessions).toBe(data.hourly_patterns!.find((x) => x.hour === r.hour)!.sessions);
    }
    for (const r of weekdayRows(data, none)!) {
      expect(r.sessions).toBe(data.daily_patterns!.find((x) => x.session_weekday === r.session_weekday)!.sessions);
    }
    for (const r of genreRows(data, none)!) {
      const f = data.genre_performance!.find((g) => g.genre === r.genre)!;
      expect(r.plays).toBe(f.plays);
      expect(r.unique_listeners).toBe(f.unique_listeners);
    }
  });

  it('cohorts, cancellations, MRR by country', () => {
    for (const r of cohortRows(data, none)!) {
      const f = data.cohort_retention!.find((c) => c.signup_quarter === r.signup_quarter)!;
      expect(r.cohort_size).toBe(f.cohort_size);
      expect(r.retention_90d).toBe(f.retention_90d);
    }
    for (const r of cancellations(data, none)!) {
      expect(r.churn_count).toBe(data.monthly_churn!.find((m) => m.year_month === r.year_month)!.churn_count);
    }
    // The fixed table splits by the country on each user's last subscription event, the cubes by home
    // country. The total is the same; 9 paying users ($109.91 of MRR) last subscribed from another country.
    const rows = countryMoney(data, none)!;
    close(rows.reduce((a, r) => a + r.total_mrr, 0), data.mrr_by_country!.reduce((a, r) => a + r.total_mrr, 0));
    const moved = rows.reduce((a, r) => a + Math.abs(r.total_mrr - data.mrr_by_country!.find((m) => m.country_code === r.country_code)!.total_mrr), 0);
    expect(moved).toBeLessThanOrEqual(2 * 109.91 + 0.01);
  });

  it('fraud rates, devices, hours; LTV and tier mix', () => {
    for (const r of fraudRates(data, none, 'c')!) {
      const f = data.fraud_by_country!.find((x) => x.country_code === r.country_code)!;
      expect(r.fraud).toBe(f.fraud);
    }
    for (const r of fraudRates(data, none, 'age')!) expect(r.fraud).toBe(data.fraud_by_age!.find((x) => x.age_group === r.age_group)!.fraud);
    for (const r of deviceFraud(data, none)!) expect(r.fraud).toBe(data.device_fraud!.find((x) => x.device_type === r.device_type)!.fraud);
    for (const r of hourlyFraud(data, none)!) expect(r.fraud).toBe(data.hourly_fraud!.find((x) => x.hour === r.hour)!.fraud);
    for (const r of ltvRows(data, none, 't')!) close(Number(r.avg_ltv), Number(data.ltv_by_tier!.find((x) => x.subscription_tier === r.subscription_tier)!.avg_total_ltv), 0.01);
    for (const r of tierMix(data, none, 'age')!) close(Number(r.Free), Number(data.tier_by_age!.find((x) => x.age_group === r.age_group)!.Free), 0.01);
  });

  it('Exclude: users without a fraud flag match the non-fraud headline', () => {
    const genuine = dataForPopulation(data, 'genuine', 'executive');
    const k = kpis(genuine, { ...none, population: 'genuine' })!;
    close(k.mrr, data.non_fraud!.headline_numbers!.latest_total_mrr_usd!);
    expect(k.users).toBe(data.non_fraud!.headline_numbers!.total_users);
  });
});

describe('cube views with filters', () => {
  const arbSel = fc.record({
    countries: fc.subarray(COUNTRIES),
    tiers: fc.subarray(TIERS),
    population: fc.constantFrom<'all' | 'genuine'>('all', 'genuine'),
  });

  it('sessions of the selected segments add up to the sessions of each part (property)', () => {
    fc.assert(fc.property(arbSel, (s) => {
      const sel: Selection = { ...s, dateRange: null };
      const whole = total(select(data, 'sessions_month', sel), ['sessions'] as const).sessions;
      const countries = sel.countries.length ? sel.countries : COUNTRIES;
      const parts = countries.reduce((a, c) => a + total(select(data, 'sessions_month', { ...sel, countries: [c] }), ['sessions'] as const).sessions, 0);
      expect(parts).toBe(whole);
    }), { numRuns: 40 });
  });

  it('every view returns finite numbers for any selection, and no NaN on an empty one (property)', () => {
    fc.assert(fc.property(arbSel, (s) => {
      const sel: Selection = { ...s, dateRange: ['2023-03', '2023-08'] };
      const k = kpis(data, sel)!;
      expect(Number.isFinite(k.mrr)).toBe(true);
      expect(Number.isFinite(k.hours)).toBe(true);
      for (const r of mrrRows(data, sel)!) expect(Number.isFinite(r.cumulative_mrr)).toBe(true);
      const sc = scorecardValues(data, sel)!;
      expect(Number.isNaN(sc.skip) || Number.isFinite(sc.skip)).toBe(true);
    }), { numRuns: 30 });
  });

  it('a country filter changes the numbers', () => {
    const fr = { ...none, countries: ['FR'] };
    expect(kpis(data, fr)!.mrr).toBeLessThan(kpis(data, none)!.mrr);
    expect(hourlyRows(data, fr)![3].sessions).toBeLessThan(hourlyRows(data, none)![3].sessions as number);
  });

  it('a date range limits the months and moves the MRR to the range end', () => {
    const sel = { ...none, dateRange: ['2023-01', '2023-12'] as const };
    const rows = mrrRows(data, sel)!;
    expect(rows[0].year_month).toBe('2023-01');
    expect(rows[rows.length - 1].year_month).toBe('2023-12');
    expect(kpis(data, sel)!.mrr).toBe(rows[rows.length - 1].cumulative_mrr);
  });

  it('charts split by country ignore the country filter, so other markets stay visible', () => {
    expect(countryMoney(data, { ...none, countries: ['FR'] })!.length).toBe(COUNTRIES.length);
    expect(fraudRates(data, { ...none, countries: ['FR'] }, 'c')!.length).toBe(COUNTRIES.length);
  });

  it('a selection with no users gives empty rows, not NaN', () => {
    const sel = { ...none, countries: ['XX'] };
    expect(hourlyRows(data, sel)).toEqual([]);
    expect(kpis(data, sel)!.revenuePerUser).toBeNull();
    expect(kpis(data, sel)!.skipPct).toBeNull();
  });
});

describe('committed cubes', () => {
  it('hold no user IDs and nothing finer than a month', () => {
    for (const [name, cube] of Object.entries(data.cubes ?? {})) {
      if (name === '_meta') continue;
      const cols = (cube as { cols: string[] }).cols;
      expect(cols).not.toContain('user_id');
      expect(cols.some((c) => /date|_ts$|day/.test(c))).toBe(false);
    }
  });
});

describe('user-history views (free conversion, early churn, pre-churn, tier migration)', () => {
  const genuine = dataForPopulation(data, 'genuine', 'segments');
  const gsel: Selection = { ...none, population: 'genuine' };
  const cases: [string, DashboardData, Selection, NonNullable<DashboardData['non_fraud']>][] = [
    ['all users', data, none, data as NonNullable<DashboardData['non_fraud']>],
    ['users without a flag', genuine, gsel, data.non_fraud!],
  ];

  for (const [name, d, s, fixed] of cases) {
    it(`match the fixed tables without filters: ${name}`, () => {
      expect(freeConversion(d, s)).toEqual(fixed.free_conversion);
      const churn = churnByEngagement(d, s)!;
      const want = fixed.churn_by_engagement!;
      expect(churn.map((r) => [r.engagement_bucket, r.user_count, r.churned_count])).toEqual(want.map((r) => [r.engagement_bucket, r.user_count, r.churned_count]));
      churn.forEach((r, i) => close(Number(r.churn_rate), Number(want[i].churn_rate), 1e-9));
      const pre = preChurn(d, s)!;
      for (const [k, v] of Object.entries(fixed.pre_churn_behavior!)) {
        expect(pre[k].unique_users).toBe(v.unique_users);
        close(pre[k].sessions_per_user, v.sessions_per_user, 0.051);
        close(pre[k].skip_rate_pct, v.skip_rate_pct, 0.051);
        close(pre[k].avg_duration_sec, v.avg_duration_sec, 0.051);
      }
      expect(migrationMatrix(d, s)).toEqual(fixed.tier_migration_matrix);
    });
  }

  it('countries add up to the whole: Free listeners, churned users and tier changes', () => {
    for (const population of ['all', 'genuine'] as const) {
      const d = population === 'genuine' ? genuine : data;
      const whole: Selection = { ...none, population };
      const parts = COUNTRIES.map((c) => ({ ...whole, countries: [c] }));
      const free = (s: Selection) => { const f = freeConversion(d, s)!; return f.heavy_free_users + f.light_free_users; };
      expect(parts.reduce((a, p) => a + free(p), 0)).toBe(free(whole));
      const churned = (s: Selection) => churnByEngagement(d, s)!.reduce((a, r) => a + Number(r.churned_count), 0);
      expect(parts.reduce((a, p) => a + churned(p), 0)).toBe(churned(whole));
      const moves = (s: Selection) => Number(migrationMatrix(d, s)!.at(-1)!.All);
      expect(parts.reduce((a, p) => a + moves(p), 0)).toBe(moves(whole));
    }
  });

  it('a tier filter without Free has no Free listeners; a filter keeps the threshold', () => {
    const premium = freeConversion(data, { ...none, tiers: ['Premium'] })!;
    expect(premium.heavy_free_users + premium.light_free_users).toBe(0);
    expect(freeConversion(data, { ...none, countries: ['FR'] })!.heavy_threshold_sessions).toBe(97);
    expect(freeConversion(genuine, { ...gsel, countries: ['FR'] })!.heavy_threshold_sessions).toBe(60);
  });

  it('ignore the date range', () => {
    const ranged: Selection = { ...none, dateRange: ['2023-01', '2023-06'] };
    expect(freeConversion(data, ranged)).toEqual(freeConversion(data, none));
    expect(migrationMatrix(data, ranged)).toEqual(migrationMatrix(data, none));
  });
});

describe('upgrades by kind (December analysis, 07_december_upgrades.py)', () => {
  const sum = (rows: ReturnType<typeof upgradesByKind>) => rows!.reduce((a, r) => a + r.user + r.recon + r.batch, 0);

  it('without filters: every upgrade once, the last-day batch in December 2024', () => {
    const rows = upgradesByKind(data, none)!;
    expect(rows).toHaveLength(48);
    expect(sum(rows)).toBe(1059);
    const dec = rows.find((r) => r.year_month === '2024-12')!;
    expect(dec).toEqual({ year_month: '2024-12', user: 13, recon: 25, batch: 76 });
    expect(rows.filter((r) => r.batch > 0).map((r) => r.year_month)).toEqual(['2024-12']);
    const b = upgradeBatch(rows)!;
    expect(b).toMatchObject({ month: '2024-12', batch: 76, withoutBatch: 38 });
    close(b.otherMonths!, 26.5, 0.051);
  });

  it('without flagged users the batch is 26 upgrades', () => {
    const g = dataForPopulation(data, 'genuine', 'revenue');
    expect(upgradeBatch(upgradesByKind(g, { ...none, population: 'genuine' })!)!.batch).toBe(26);
  });

  it('follows country and month filters; countries add up to the whole', () => {
    const whole = sum(upgradesByKind(data, none));
    expect(COUNTRIES.reduce((a, c) => a + sum(upgradesByKind(data, { ...none, countries: [c] })), 0)).toBe(whole);
    const ranged = upgradesByKind(data, { ...none, dateRange: ['2023-01', '2023-12'] })!;
    expect(ranged).toHaveLength(12);
    expect(upgradeBatch(ranged)).toBeNull();
  });
});

describe('early listeners (08_early_listeners.py)', () => {
  const pick = (rows: ReturnType<typeof churnByEngagement>) => rows!.map((r) => [r.paid_cancel_count, r.came_back_count, r.stopped_count]);

  it('heavy early listeners have the most churn events but keep paying', () => {
    const rows = churnByEngagement(data, none)!;
    expect(pick(rows)).toEqual([[42, 25, 5], [32, 26, 1], [56, 49, 0], [70, 66, 0]]);
    close(Number(rows[3].paying_now_rate), 205 / 227, 1e-9);
    close(Number(rows[0].paying_now_rate), 106 / 236, 1e-9);
  });

  it('without flagged users: every heavy paid canceller came back', () => {
    const g = dataForPopulation(data, 'genuine', 'segments');
    const rows = churnByEngagement(g, { ...none, population: 'genuine' })!;
    expect(pick(rows)).toEqual([[19, 11, 4], [6, 4, 1], [22, 20, 0], [33, 33, 0]]);
  });

  it('countries add up to the whole', () => {
    const whole = churnByEngagement(data, none)!;
    const parts = COUNTRIES.map((c) => churnByEngagement(data, { ...none, countries: [c] })!);
    for (const key of ['paid_cancel_count', 'came_back_count', 'stopped_count'] as const) {
      whole.forEach((r) => {
        const sum = parts.reduce((a, rows) => a + Number(rows.find((x) => x.engagement_bucket === r.engagement_bucket)?.[key] ?? 0), 0);
        expect(sum).toBe(r[key]);
      });
    }
  });
});

describe('upgrades from Free by last month (10_free_upgrades.py)', () => {
  it('rises with Free sessions in the 30 days before', () => {
    const rows = freeMonths(data, none)!;
    expect(rows.map((r) => [r.bucket, r.months, r.upgrades, r.reconciliation])).toEqual([
      ['0', 1062, 61, 5], ['1-2', 1352, 121, 40], ['3-5', 1033, 130, 44], ['6-15', 1042, 147, 53], ['16+', 721, 109, 37],
    ]);
    close(rows[0].rate, 0.0574, 0.0001);
    close(rows[4].rate, 0.1512, 0.0001);
  });

  it('without flagged users: 5.4% after no sessions, 18.3% after 16+', () => {
    const g = dataForPopulation(data, 'genuine', 'segments');
    const rows = freeMonths(g, { ...none, population: 'genuine' })!;
    close(rows[0].rate, 0.0543, 0.0001);
    close(rows[4].rate, 0.1832, 0.0001);
  });

  it('countries add up; dates do not change it', () => {
    const whole = freeMonths(data, none)!;
    const parts = COUNTRIES.map((c) => freeMonths(data, { ...none, countries: [c] })!);
    whole.forEach((r) => expect(parts.reduce((a, rows) => a + (rows.find((x) => x.bucket === r.bucket)?.months ?? 0), 0)).toBe(r.months));
    expect(freeMonths(data, { ...none, dateRange: ['2023-01', '2023-12'] })).toEqual(whole);
  });
});

