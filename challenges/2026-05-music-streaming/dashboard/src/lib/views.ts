// Card data computed from the filter cubes (ADR 0005, spec docs/specs/2026-05-filters.md).
// Every function returns rows in the shape the card already used, or null when the data has no cubes
// (older data files and test fixtures), so the card can fall back to its fixed table.
//
// Charts that are themselves split by a filter dimension (MRR by country, revenue by tier, fraud by
// country) ignore that one filter and highlight the selection instead, so a click on a bar does not
// make the other bars disappear.
import type { CohortRow, DashboardData, FreeConversion, HourlyFraudRow, MrrRow, PreChurnBehavior, RevenueTierRow } from './types';
import type { Row } from './filters';
import type { CountryMoney } from './shape';
import { cubeRows, endMonth, hasCubes, mrrAt, ratio, select, sumBy, total, type Selection } from './cubes';

const TIER_ORDER = ['Free', 'Premium', 'Family'];
const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const AGE_ORDER = ['<18', '18-25', '26-35', '36-45', '46-55', '55+'];
const pct = (a: number, b: number) => (b ? (a / b) * 100 : 0);
const share = (a: number, b: number) => (b ? a / b : 0);
const round1 = (v: number) => Math.round(v * 10) / 10;

/** Country code -> name, from the fixed tables that carry both. */
export function countryNames(data: DashboardData): Map<string, string> {
  const out = new Map<string, string>();
  for (const rows of [data.mrr_by_country, data.fraud_by_country, data.ltv_by_country, data.revenue_by_country] as (Row[] | undefined)[]) {
    for (const r of rows ?? []) if (r.country_code && r.country_name) out.set(String(r.country_code), String(r.country_name));
  }
  return out;
}

const without = (sel: Selection, dim: 'countries' | 'tiers' | 'dateRange'): Selection =>
  ({ ...sel, [dim]: dim === 'dateRange' ? null : [] });
/** The Fraud tab compares flagged and other users, so it always looks at both. */
const everyone = (sel: Selection): Selection => ({ ...sel, population: 'all' });

/** All months of the MRR series, from the first event to the end of the data. */
function allMonths(data: DashboardData): string[] {
  return [...new Set(cubeRows(data.cubes?.mrr_level).map((r) => String(r.month)))].sort();
}

// ---------- Executive and Revenue ----------

export function mrrRows(data: DashboardData, sel: Selection): MrrRow[] | null {
  if (!hasCubes(data)) return null;
  const changes = sumBy(select(data, 'mrr_month', sel, 'month'), 'month', ['signup', 'upgrade', 'downgrade', 'churn', 'retention'] as const);
  const levels = sumBy(select(data, 'mrr_level', without(sel, 'dateRange')), 'month', ['mrr'] as const);
  const [from, to] = sel.dateRange ?? ['0000', '9999'];
  return allMonths(data)
    .filter((m) => m >= from && m <= to)
    .map((m) => {
      const c = changes.get(m) ?? { signup: 0, upgrade: 0, downgrade: 0, churn: 0, retention: 0 };
      return {
        year_month: m,
        net_new: c.signup,
        expansion: c.upgrade,
        contraction: c.downgrade,
        churned: c.churn,
        net_change: c.signup + c.upgrade + c.downgrade + c.churn + c.retention,
        cumulative_mrr: levels.get(m)?.mrr ?? 0,
      };
    });
}

export interface Kpis {
  mrr: number;
  endMonth: string;
  revenuePerUser: number | null;
  hours: number;
  skipPct: number | null;
  discoveryPct: number | null;
  users: number;
  flaggedUsers: number;
  /** Selected users, flagged ones included: the base of the fraud numbers. */
  allUsers: number;
  flaggedMrr: number;
  /** MRR of the selected users, flagged ones included. */
  allMrr: number;
}

export function kpis(data: DashboardData, sel: Selection): Kpis | null {
  if (!hasCubes(data)) return null;
  const s = total(select(data, 'sessions_month', sel, 'month'), ['sessions', 'seconds', 'skips', 'disc', 'revenue'] as const);
  const users = total(select(data, 'users', sel), ['users'] as const).users;
  const all = everyone(sel);
  const allUsers = total(select(data, 'users', all), ['users'] as const).users;
  const flaggedUsers = total(select(data, 'users', all).filter((c) => c.f === 1), ['users'] as const).users;
  const end = endMonth(data, sel);
  const allLevel = select(data, 'mrr_level', without(all, 'dateRange')).filter((c) => c.month === end);
  return {
    mrr: mrrAt(data, sel, end).mrr,
    endMonth: end,
    revenuePerUser: ratio(s.revenue, users),
    hours: s.seconds / 3600,
    skipPct: s.sessions ? (s.skips / s.sessions) * 100 : null,
    discoveryPct: s.sessions ? (s.disc / s.sessions) * 100 : null,
    users,
    flaggedUsers,
    allUsers,
    flaggedMrr: total(allLevel.filter((c) => c.f === 1), ['mrr'] as const).mrr,
    allMrr: total(allLevel, ['mrr'] as const).mrr,
  };
}

/** Values for the health scorecard: MRR growth over the 12 months to the end month, mean 90-day retention, skip, discovery, fraud. */
export function scorecardValues(data: DashboardData, sel: Selection) {
  const k = kpis(data, sel);
  if (!k) return null;
  const months = allMonths(data);
  const i = months.indexOf(k.endMonth);
  const prev = i >= 12 ? mrrAt(data, sel, months[i - 12]).mrr : 0;
  const cohorts = cohortRows(data, sel) ?? [];
  const r90 = cohorts.map((c) => c.retention_90d).filter((v): v is number => typeof v === 'number');
  return {
    growth: prev > 0 ? ((k.mrr - prev) / prev) * 100 : NaN,
    retention: r90.length ? r90.reduce((a, b) => a + b, 0) / r90.length : NaN,
    skip: k.skipPct ?? NaN,
    discovery: k.discoveryPct ?? NaN,
    fraud: k.allUsers ? (k.flaggedUsers / k.allUsers) * 100 : NaN,
  };
}

/** Revenue by the tier each session was played on. Ignores the tier filter; the chart highlights it. */
export function revenueByTier(data: DashboardData, sel: Selection): RevenueTierRow[] | null {
  if (!hasCubes(data)) return null;
  const by = sumBy(select(data, 'sessions_tier', without(sel, 'tiers')), 'st', ['sessions', 'seconds', 'skips', 'revenue', 'listeners'] as const);
  const all = [...by.values()].reduce((acc, r) => ({ sessions: acc.sessions + r.sessions, revenue: acc.revenue + r.revenue }), { sessions: 0, revenue: 0 });
  return TIER_ORDER.filter((t) => by.has(t)).map((t) => {
    const r = by.get(t)!;
    return {
      subscription_tier: t,
      sessions: r.sessions,
      total_revenue: r.revenue,
      avg_revenue_per_session: share(r.revenue, r.sessions),
      avg_duration: share(r.seconds, r.sessions),
      skip_rate: share(r.skips, r.sessions),
      unique_users: r.listeners,
      revenue_share_pct: round1(pct(r.revenue, all.revenue)),
      session_share_pct: round1(pct(r.sessions, all.sessions)),
      arpu: share(r.revenue, r.listeners),
    };
  });
}

/** MRR at the end month, revenue share and paid share, by home country. Ignores the country filter. */
export function countryMoney(data: DashboardData, sel: Selection): CountryMoney[] | null {
  if (!hasCubes(data)) return null;
  const s = without(sel, 'countries');
  const end = endMonth(data, s);
  const level = sumBy(select(data, 'mrr_level', without(s, 'dateRange')).filter((c) => c.month === end), 'c', ['mrr', 'paying'] as const);
  const revenue = sumBy(select(data, 'sessions_month', s, 'month'), 'c', ['revenue'] as const);
  const users = sumBy(select(data, 'users', s), 'c', ['users'] as const);
  const mrrTotal = [...level.values()].reduce((a, r) => a + r.mrr, 0);
  const revTotal = [...revenue.values()].reduce((a, r) => a + r.revenue, 0);
  const names = countryNames(data);
  return [...users.keys()]
    .map((code) => {
      const l = level.get(code) ?? { mrr: 0, paying: 0 };
      const u = users.get(code)!.users;
      return {
        country_code: code,
        country_name: names.get(code) ?? code,
        total_mrr: l.mrr,
        mrr_share_pct: round1(pct(l.mrr, mrrTotal)),
        revenue_share_pct: round1(pct(revenue.get(code)?.revenue ?? 0, revTotal)),
        paid_share_pct: u ? pct(l.paying, u) : null,
      };
    })
    .sort((a, b) => b.total_mrr - a.total_mrr);
}

export function cohortRows(data: DashboardData, sel: Selection): CohortRow[] | null {
  if (!hasCubes(data)) return null;
  const days = [30, 90, 180, 365, 730] as const;
  const fields = ['size', ...days.flatMap((d) => [`e${d}`, `k${d}`])] as const;
  const by = sumBy(select(data, 'cohorts', without(sel, 'dateRange')), 'q', fields as unknown as string[]);
  return [...by.keys()].sort().map((q) => {
    const r = by.get(q)!;
    const row: CohortRow = { signup_quarter: q, cohort_size: r.size, retention_30d: null, retention_90d: null, retention_180d: null, retention_365d: null, retention_730d: null };
    for (const d of days) row[`retention_${d}d`] = r[`e${d}`] ? round1(pct(r[`k${d}`], r[`e${d}`])) : null;
    return row;
  });
}

/**
 * Churn events by month and the MRR they cost. With the newer cube also paid cancellations, how many
 * of them were followed by an upgrade, and the MRR of the rest (09_cancellation_cost.py).
 */
export function cancellations(data: DashboardData, sel: Selection): Row[] | null {
  if (!hasCubes(data)) return null;
  const cells = select(data, 'mrr_month', sel, 'month');
  const detailed = cells.some((c) => 'pcs' in c);
  const by = sumBy(cells, 'month', ['churns', 'churn', 'pcs', 'back', 'not_back'] as const);
  return [...by.entries()]
    .filter(([, r]) => r.churns > 0)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([m, r]) => ({
      year_month: m,
      churn_count: r.churns,
      revenue_lost: r.churn,
      ...(detailed ? { paid_cancellations: r.pcs, came_back: r.back, mrr_not_back: r.not_back } : {}),
    }));
}

export interface CancellationSummary {
  months: number;
  paid: number;
  cameBack: number;
  /** MRR lost a month, as a positive number. */
  mrrPerMonth: number;
  /** MRR a month of the paid cancellations with no later upgrade. */
  notBackPerMonth: number;
}

/** Totals over the given months, or null when the rows have no paid-cancellation detail. */
export function cancellationSummary(rows: Row[]): CancellationSummary | null {
  if (!rows.length || rows.some((r) => r.paid_cancellations === undefined)) return null;
  const sum = (k: string) => rows.reduce((a, r) => a + (Number(r[k]) || 0), 0);
  return {
    months: rows.length,
    paid: sum('paid_cancellations'),
    cameBack: sum('came_back'),
    mrrPerMonth: -sum('revenue_lost') / rows.length,
    notBackPerMonth: -sum('mrr_not_back') / rows.length,
  };
}

// ---------- Listening and Content ----------

function sessionsBy(data: DashboardData, sel: Selection, cube: 'sessions_hour' | 'sessions_weekday', key: string, order: string[]): Row[] {
  const by = sumBy(select(data, cube, sel), key, ['sessions', 'seconds', 'skips'] as const);
  const all = [...by.values()].reduce((a, r) => a + r.sessions, 0);
  return order.filter((k) => by.has(k)).map((k) => {
    const r = by.get(k)!;
    return { k, sessions: r.sessions, avg_duration: share(r.seconds, r.sessions), skip_rate: share(r.skips, r.sessions), session_share_pct: round1(pct(r.sessions, all)) };
  });
}

export function hourlyRows(data: DashboardData, sel: Selection): Row[] | null {
  if (!hasCubes(data)) return null;
  return sessionsBy(data, sel, 'sessions_hour', 'hour', Array.from({ length: 24 }, (_, h) => String(h))).map(({ k, ...r }) => ({ hour: Number(k), ...r }));
}

export function weekdayRows(data: DashboardData, sel: Selection): Row[] | null {
  if (!hasCubes(data)) return null;
  return sessionsBy(data, sel, 'sessions_weekday', 'wd', WEEKDAYS).map(({ k, ...r }) => ({ session_weekday: k, ...r }));
}

export function monthlyTrendRows(data: DashboardData, sel: Selection): Row[] | null {
  if (!hasCubes(data)) return null;
  const by = sumBy(select(data, 'sessions_month', sel, 'month'), 'month', ['sessions', 'seconds', 'skips', 'revenue'] as const);
  return [...by.keys()].sort().map((m) => {
    const r = by.get(m)!;
    return { year_month: m, sessions: r.sessions, revenue: r.revenue, avg_duration: share(r.seconds, r.sessions), skip_rate: share(r.skips, r.sessions) };
  });
}

export function genreRows(data: DashboardData, sel: Selection): Row[] | null {
  if (!hasCubes(data)) return null;
  const by = sumBy(select(data, 'sessions_genre', sel), 'g', ['plays', 'seconds', 'skips', 'disc', 'revenue', 'listeners'] as const);
  return [...by.entries()].map(([g, r]) => ({
    genre: g,
    genre_name: g,
    plays: r.plays,
    sessions: r.plays,
    total_revenue: r.revenue,
    unique_listeners: r.listeners,
    avg_duration: share(r.seconds, r.plays),
    skip_rate: share(r.skips, r.plays),
    discovery_rate: share(r.disc, r.plays),
  }));
}

/** Engagement by the tier each session was played on, for the session tiers the tier filter picks. */
export function engagementByTier(data: DashboardData, sel: Selection): Row[] | null {
  if (!hasCubes(data)) return null;
  const by = sumBy(select(data, 'sessions_tier', without(sel, 'tiers')), 'st', ['sessions', 'seconds', 'skips', 'disc', 'listeners'] as const);
  return TIER_ORDER.filter((t) => by.has(t) && (!sel.tiers.length || sel.tiers.includes(t))).map((t) => {
    const r = by.get(t)!;
    return {
      subscription_tier: t,
      unique_users: r.listeners,
      sessions_per_user: round1(share(r.sessions, r.listeners)),
      hours_per_user: share(r.seconds / 3600, r.listeners),
      avg_duration: share(r.seconds, r.sessions),
      skip_rate: share(r.skips, r.sessions),
      discovery_rate: share(r.disc, r.sessions),
    };
  });
}

// ---------- Segments ----------

type UserKey = 'c' | 't' | 'age';
const LABEL_KEY: Record<UserKey, string> = { c: 'country_name', t: 'subscription_tier', age: 'age_group' };

function keyOrder(key: UserKey, keys: string[], names: Map<string, string>): string[] {
  if (key === 't') return TIER_ORDER.filter((t) => keys.includes(t));
  if (key === 'age') return AGE_ORDER.filter((a) => keys.includes(a)).concat(keys.filter((a) => !AGE_ORDER.includes(a)));
  return [...keys].sort((a, b) => (names.get(a) ?? a).localeCompare(names.get(b) ?? b));
}

/** Share of each tier (by current tier), in percent, per country or age group. The tier filter only hides tiers. */
export function tierMix(data: DashboardData, sel: Selection, key: 'c' | 'age'): Row[] | null {
  if (!hasCubes(data)) return null;
  const cells = select(data, 'users', without(sel, 'tiers'));
  const names = countryNames(data);
  const groups = sumBy(cells, key, ['users'] as const);
  return keyOrder(key, [...groups.keys()], names).map((k) => {
    const n = groups.get(k)!.users;
    const row: Row = { [LABEL_KEY[key]]: key === 'c' ? names.get(k) ?? k : k, country_code: key === 'c' ? k : undefined };
    for (const t of TIER_ORDER) row[t] = pct(total(cells.filter((c) => String(c[key]) === k && c.t === t), ['users'] as const).users, n);
    return row;
  });
}

/** Average lifetime value per user by tier, country or age group. */
export function ltvRows(data: DashboardData, sel: Selection, key: UserKey): Row[] | null {
  if (!hasCubes(data)) return null;
  const names = countryNames(data);
  const by = sumBy(select(data, 'users', sel), key, ['users', 'session_rev', 'sub_rev'] as const);
  return keyOrder(key, [...by.keys()], names).map((k) => {
    const r = by.get(k)!;
    return { [LABEL_KEY[key]]: key === 'c' ? names.get(k) ?? k : k, country_code: key === 'c' ? k : undefined, user_count: r.users, avg_ltv: share(r.session_rev + r.sub_rev, r.users) };
  });
}

// ---------- Fraud (always flagged and other users) ----------

/** Flagged share of users by country, tier or age group. The country chart ignores the country filter. */
export function fraudRates(data: DashboardData, sel: Selection, key: UserKey): Row[] | null {
  if (!hasCubes(data)) return null;
  const s = key === 'c' ? without(everyone(sel), 'countries') : everyone(sel);
  const cells = select(data, 'users', s);
  const names = countryNames(data);
  const all = sumBy(cells, key, ['users'] as const);
  const flagged = sumBy(cells.filter((c) => c.f === 1), key, ['users'] as const);
  return keyOrder(key, [...all.keys()], names).map((k) => {
    const t = all.get(k)!.users;
    const f = flagged.get(k)?.users ?? 0;
    return { [LABEL_KEY[key]]: key === 'c' ? names.get(k) ?? k : k, country_code: key === 'c' ? k : undefined, total: t, fraud: f, fraud_rate: round1(pct(f, t)) };
  });
}

export function deviceFraud(data: DashboardData, sel: Selection): Row[] | null {
  if (!hasCubes(data)) return null;
  const cells = select(data, 'sessions_device', everyone(sel));
  const all = sumBy(cells, 'd', ['sessions'] as const);
  const flagged = sumBy(cells.filter((c) => c.f === 1), 'd', ['sessions'] as const);
  return [...all.entries()].map(([d, r]) => {
    const f = flagged.get(d)?.sessions ?? 0;
    return { device_type: d, non_fraud: r.sessions - f, fraud: f, total: r.sessions, fraud_pct: round1(pct(f, r.sessions)) };
  });
}

export function hourlyFraud(data: DashboardData, sel: Selection): HourlyFraudRow[] | null {
  if (!hasCubes(data)) return null;
  const cells = select(data, 'sessions_hour', everyone(sel));
  const all = sumBy(cells, 'hour', ['sessions'] as const);
  const flagged = sumBy(cells.filter((c) => c.f === 1), 'hour', ['sessions'] as const);
  return Array.from({ length: 24 }, (_, h) => String(h)).filter((h) => all.has(h)).map((h) => {
    const t = all.get(h)!.sessions;
    const f = flagged.get(h)?.sessions ?? 0;
    return { hour: Number(h), non_fraud: t - f, fraud: f, total: t, fraud_pct: round1(pct(f, t)) };
  });
}

// ---------- User histories (Segments, Listening, Opportunities) ----------
// Each is about a user's whole history, so these ignore the date range. Thresholds and quartiles
// are set on the population the view shows (keys h/e for all users, hg/eg for users without a
// flag), so a country or tier filter only adds up users and never moves a threshold.

const wholeHistory = (sel: Selection): Selection => ({ ...sel, dateRange: null });
const isGenuine = (sel: Selection) => sel.population === 'genuine';

/** Free-to-paid conversion, heavy against light Free listeners (current tier Free, with sessions). */
export function freeConversion(data: DashboardData, sel: Selection): FreeConversion | null {
  if (!data.cubes?.free_conv) return null;
  const g = isGenuine(sel);
  const by = sumBy(select(data, 'free_conv', wholeHistory(sel)), g ? 'hg' : 'h', ['users', 'upgraded'] as const);
  const heavy = by.get('1') ?? { users: 0, upgraded: 0 };
  const light = by.get('0') ?? { users: 0, upgraded: 0 };
  return {
    heavy_free_conversion_pct: round1(pct(heavy.upgraded, heavy.users)),
    light_free_conversion_pct: round1(pct(light.upgraded, light.users)),
    heavy_threshold_sessions: data.cubes._meta?.heavy_threshold?.[g ? 'genuine' : 'all'] ?? 0,
    heavy_free_users: heavy.users,
    light_free_users: light.users,
  };
}

const ENGAGEMENT = ['Low (Q1)', 'Med-Low (Q2)', 'Med-High (Q3)', 'High (Q4)'];

/**
 * Churn by first-90-day sessions, in the population's quartiles. Empty quartiles are left out.
 * With the newer cube it also says what the churn was (08_early_listeners.py): a paid cancellation,
 * an upgrade after it, paying now, and no session in the last 90 days.
 */
export function churnByEngagement(data: DashboardData, sel: Selection): Row[] | null {
  if (!data.cubes?.early_churn) return null;
  const names = data.cubes._meta?.engagement_buckets ?? ENGAGEMENT;
  const cells = select(data, 'early_churn', wholeHistory(sel));
  const detailed = cells.some((c) => 'paid_cancel' in c);
  const by = sumBy(cells, isGenuine(sel) ? 'eg' : 'e', ['users', 'sessions', 'seconds', 'churned', 'paid_cancel', 'came_back', 'paying', 'stopped'] as const);
  return names.flatMap((name, i) => {
    const r = by.get(String(i));
    if (!r?.users) return [];
    return [{
      engagement_bucket: name,
      user_count: r.users,
      avg_sessions_90d: share(r.sessions, r.users),
      avg_hours_90d: share(r.seconds / 3600, r.users),
      churned_count: r.churned,
      churn_rate: share(r.churned, r.users),
      ...(detailed ? {
        paid_cancel_count: r.paid_cancel,
        paid_cancel_rate: share(r.paid_cancel, r.users),
        came_back_count: r.came_back,
        paying_now_rate: share(r.paying, r.users),
        stopped_count: r.stopped,
      } : {}),
    }];
  });
}

/** Listening 0-90 and 90-180 days before a cancellation, and over the last 90 days for users who stayed. */
export function preChurn(data: DashboardData, sel: Selection): PreChurnBehavior | null {
  if (!data.cubes?.pre_churn) return null;
  const by = sumBy(select(data, 'pre_churn', wholeHistory(sel)), 'w', ['sessions', 'users', 'seconds', 'skips', 'revenue'] as const);
  const stats = (w: string) => {
    const r = by.get(w);
    if (!r?.users) return null;
    return {
      sessions_per_user: round1(r.sessions / r.users),
      avg_duration_sec: round1(share(r.seconds, r.sessions)),
      skip_rate_pct: round1(pct(r.skips, r.sessions)),
      avg_revenue_per_user: Math.round((r.revenue / r.users) * 1e4) / 1e4,
      unique_users: r.users,
    };
  };
  const groups = {
    '0_90_days_before_churn': stats('0_90'),
    '90_180_days_before_churn': stats('90_180'),
    non_churned_last_90_days: stats(isGenuine(sel) ? 'stay_g' : 'stay'),
  };
  // The card compares each window with users who stayed; without all three there is nothing to show.
  return Object.values(groups).every(Boolean) ? (groups as PreChurnBehavior) : null;
}

/** Tier changes as a from-tier by to-tier table with totals, the shape of tier_migration_matrix. */
export function migrationMatrix(data: DashboardData, sel: Selection): Row[] | null {
  if (!data.cubes?.migration) return null;
  const cells = select(data, 'migration', wholeHistory(sel));
  const tiers = [...TIER_ORDER].sort();
  const count = (fr: string | null, to: string | null) =>
    total(cells.filter((c) => (fr === null || c.fr === fr) && (to === null || c.to === to)), ['events'] as const).events;
  const row = (fr: string | null): Row => {
    const r: Row = { from_tier: fr ?? 'All' };
    for (const to of tiers) r[to] = count(fr, to);
    r.All = count(fr, null);
    return r;
  };
  return [...tiers.map(row), row(null)];
}

// ---------- Upgrades by kind (analysis/scripts/07_december_upgrades.py) ----------

export interface UpgradeMonth {
  year_month: string;
  /** Upgrades with a user-facing trigger: organic, ads, promos, referrals, content launches. */
  user: number;
  /** Other "reconciliation" upgrades. */
  recon: number;
  /** Upgrades in the reconciliation batch stamped on the last day of the data. */
  batch: number;
}

/** Upgrade events per month, split by kind. Follows every filter. */
export function upgradesByKind(data: DashboardData, sel: Selection): UpgradeMonth[] | null {
  if (!data.cubes?.upgrades_month) return null;
  const by = new Map<string, UpgradeMonth>();
  for (const c of select(data, 'upgrades_month', sel, 'month')) {
    const m = String(c.month);
    const row = by.get(m) ?? { year_month: m, user: 0, recon: 0, batch: 0 };
    const k = c.k === 'batch' ? 'batch' : c.k === 'recon' ? 'recon' : 'user';
    row[k] += Number(c.events) || 0;
    by.set(m, row);
  }
  const [from, to] = sel.dateRange ?? ['0000', '9999'];
  return allMonths(data).filter((m) => m >= from && m <= to).map((m) => by.get(m) ?? { year_month: m, user: 0, recon: 0, batch: 0 });
}

export interface UpgradeBatch {
  month: string;
  batch: number;
  /** That month's upgrades without the batch. */
  withoutBatch: number;
  /** Average upgrades a month over the other months of the same year in the rows. */
  otherMonths: number | null;
}

/** The last-day batch in these rows, or null when the rows do not include it. */
export function upgradeBatch(rows: UpgradeMonth[]): UpgradeBatch | null {
  const hit = rows.filter((r) => r.batch > 0).at(-1);
  if (!hit) return null;
  const year = hit.year_month.slice(0, 4);
  const others = rows.filter((r) => r.year_month.startsWith(year) && r.year_month !== hit.year_month);
  const sum = (r: UpgradeMonth) => r.user + r.recon + r.batch;
  return {
    month: hit.year_month,
    batch: hit.batch,
    withoutBatch: hit.user + hit.recon,
    otherMonths: others.length ? others.reduce((a, r) => a + sum(r), 0) / others.length : null,
  };
}

// ---------- Upgrades from Free (analysis/scripts/10_free_upgrades.py) ----------

export interface FreeMonthRow {
  /** Sessions on Free in the previous 30 days. */
  bucket: string;
  /** 30-day blocks on Free (users who signed up on Free, until their first upgrade). */
  months: number;
  upgrades: number;
  user_driven: number;
  reconciliation: number;
  /** Upgrades / months. */
  rate: number;
  user_rate: number;
  recon_rate: number;
}

const FREE_BUCKETS = ['0', '1-2', '3-5', '6-15', '16+'];

/** Upgrade rate in a 30-day block by Free sessions in the block before. Follows country and tier. */
export function freeMonths(data: DashboardData, sel: Selection): FreeMonthRow[] | null {
  if (!data.cubes?.free_months) return null;
  const by = sumBy(select(data, 'free_months', wholeHistory(sel)), 'b', ['months', 'ups', 'recon'] as const);
  return FREE_BUCKETS.flatMap((b) => {
    const r = by.get(b);
    if (!r?.months) return [];
    return [{
      bucket: b,
      months: r.months,
      upgrades: r.ups,
      user_driven: r.ups - r.recon,
      reconciliation: r.recon,
      rate: r.ups / r.months,
      user_rate: (r.ups - r.recon) / r.months,
      recon_rate: r.recon / r.months,
    }];
  });
}

