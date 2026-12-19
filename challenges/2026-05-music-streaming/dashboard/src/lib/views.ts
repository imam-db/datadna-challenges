// Card data computed from the filter cubes (ADR 0005, spec docs/specs/2026-05-filters.md).
// Every function returns rows in the shape the card already used, or null when the data has no cubes
// (older data files and test fixtures), so the card can fall back to its fixed table.
//
// Charts that are themselves split by a filter dimension (MRR by country, revenue by tier, fraud by
// country) ignore that one filter and highlight the selection instead, so a click on a bar does not
// make the other bars disappear.
import type { CohortRow, DashboardData, HourlyFraudRow, MrrRow, RevenueTierRow } from './types';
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

export function cancellations(data: DashboardData, sel: Selection): Row[] | null {
  if (!hasCubes(data)) return null;
  const by = sumBy(select(data, 'mrr_month', sel, 'month'), 'month', ['churns', 'churn'] as const);
  return [...by.entries()]
    .filter(([, r]) => r.churns > 0)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([m, r]) => ({ year_month: m, churn_count: r.churns, revenue_lost: r.churn }));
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
