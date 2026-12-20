// Opportunity sizing (spec docs/specs/2026-05-opportunities.md): each lever's baseline from the data
// and its result for an assumption, in MRR per month at this dataset's size. Pure functions; they read
// the filter cubes and return null when the data has none.
import type { DashboardData } from './types';
import { cubeRows, endMonth, hasCubes, mrrAt, select, sumBy, total, type Selection } from './cubes';
import { countryNames, freeConversion } from './views';

function months(data: DashboardData): string[] {
  return [...new Set(cubeRows(data.cubes?.mrr_level).map((r) => String(r.month)))].sort();
}

/** MRR and average MRR per paying user at the end month of the selection. */
export function endMrr(data: DashboardData, sel: Selection) {
  const end = endMonth(data, sel);
  const { mrr, paying } = mrrAt(data, sel, end);
  return { end, mrr, paying, avgPaid: paying ? mrr / paying : 0 };
}

export interface RetentionLever {
  /** Months in the window (12, or fewer at the start of the data). */
  months: number;
  /** Paid cancellations a month (all churn events with older data). */
  monthlyCancellations: number;
  monthlyMrrLost: number;
  /** Paid cancellations in the window followed by a later upgrade; null with older data. */
  cameBack: number | null;
  /** MRR a month of the paid cancellations with no later upgrade; null with older data. */
  monthlyMrrNotBack: number | null;
  /**
   * MRR kept after a year if `savedPct` of cancellations are saved and those users stay. Only the
   * cancellations that did not come back count: the others would be paying again anyway.
   */
  kept: number;
  share: number | null;
}

/**
 * Cancellations over the 12 months to the end month; MRR kept after a year when `savedPct` of them
 * are saved. With the paid-cancellation measures (09_cancellation_cost.py) only those not followed by
 * an upgrade count; older data counts every cancellation.
 */
export function retentionLever(data: DashboardData, sel: Selection, savedPct: number): RetentionLever | null {
  if (!hasCubes(data)) return null;
  const all = months(data);
  const end = endMonth(data, sel);
  const i = all.indexOf(end);
  if (i < 0) return null;
  const window = all.slice(Math.max(0, i - 11), i + 1);
  const cells = select(data, 'mrr_month', { ...sel, dateRange: [window[0], end] }, 'month');
  const detailed = cells.some((c) => 'pcs' in c);
  const t = total(cells, ['churn', 'churns', 'pcs', 'back', 'not_back'] as const);
  const monthlyMrrLost = -t.churn / window.length;
  const monthlyMrrNotBack = detailed ? -t.not_back / window.length : null;
  const kept = 12 * (savedPct / 100) * (monthlyMrrNotBack ?? monthlyMrrLost);
  const base = endMrr(data, sel).mrr;
  return {
    months: window.length,
    monthlyCancellations: (detailed ? t.pcs : t.churns) / window.length,
    monthlyMrrLost,
    cameBack: detailed ? t.back : null,
    monthlyMrrNotBack,
    kept,
    share: base ? kept / base : null,
  };
}

export interface UpgradeLever {
  lightFreeUsers: number;
  /** Today's upgrade rate of light listeners: a monthly rate with `monthly`, else a lifetime share. */
  currentPct: number;
  heavyPct: number;
  /**
   * True with the free_lever cube: rates are per 30 days, the assumption is the share of the gap to
   * heavy listeners closed (0-100), and the result is the MRR a month after a year.
   */
  monthly: boolean;
  extraUsers: number;
  avgPaid: number;
  gain: number;
  share: number | null;
  /** True when the lever covers the selected markets and tiers; false = all markets (older data). */
  followsFilters: boolean;
}

/**
 * With the free_lever cube (10_free_upgrades.py): users on Free now who had 0-5 sessions in the last
 * 30 days ("light") close `targetPct` percent of the gap between their monthly upgrade rate and that
 * of heavy listeners (6+ sessions). Rates are per kind of Free stretch (first, from signup; later,
 * after a downgrade or cancellation), from the selected markets' whole history. The result is the
 * extra paying users after 12 months, n * ((1 - rate)^12 - (1 - target)^12) per kind, valued at the
 * average MRR of a paying user and assuming they stay.
 */
function monthlyUpgradeLever(data: DashboardData, sel: Selection, gapPct: number): UpgradeLever | null {
  if (!data.cubes?.free_lever) return null;
  const whole = { ...sel, dateRange: null };
  const rateCells = select(data, 'free_lever', { ...whole, tiers: [] });
  const cells = select(data, 'free_lever', whole);
  const valueAt = endMrr(data, { ...sel, tiers: [] });
  const base = endMrr(data, sel);
  let light = 0, heavyNow = 0, extra = 0, curW = 0, heavyW = 0;
  for (const k of ['first', 'later']) {
    const side = (hv: number) => {
      const cs = cells.filter((c) => c.k === k && Number(c.hv) === hv);
      const rs = rateCells.filter((c) => c.k === k && Number(c.hv) === hv);
      const months = rs.reduce((a, c) => a + (Number(c.months) || 0), 0);
      const ups = rs.reduce((a, c) => a + (Number(c.ups) || 0), 0);
      return { now: cs.reduce((a, c) => a + (Number(c.now) || 0), 0), rate: months ? ups / months : 0 };
    };
    const l = side(0);
    const h = side(1);
    const target = l.rate + (Math.max(0, gapPct) / 100) * Math.max(0, h.rate - l.rate);
    extra += l.now * ((1 - l.rate) ** 12 - (1 - target) ** 12);
    light += l.now;
    heavyNow += h.now;
    curW += l.now * l.rate;
    heavyW += l.now * h.rate;
  }
  const gain = extra * valueAt.avgPaid;
  return {
    lightFreeUsers: light,
    currentPct: light ? (100 * curW) / light : 0,
    heavyPct: light ? (100 * heavyW) / light : 0,
    monthly: true,
    extraUsers: extra,
    avgPaid: valueAt.avgPaid,
    gain,
    share: base.mrr ? gain / base.mrr : null,
    followsFilters: true,
  };
}

/**
 * The monthly lever above when the data has its cube. Otherwise (older data): light Free listeners
 * upgrading at `targetPct` instead of today's rate. With the free_conv cube it
 * covers the selected markets and tiers; each extra upgrade is valued at the average MRR of a paying
 * user in the selected markets (all tiers, since a tier filter of Free has no paying users).
 */
export function upgradeLever(data: DashboardData, sel: Selection, targetPct: number): UpgradeLever | null {
  if (!hasCubes(data)) return null;
  const monthly = monthlyUpgradeLever(data, sel, targetPct);
  if (monthly) return monthly;
  const cubed = freeConversion(data, sel);
  const fc = cubed ?? data.free_conversion;
  if (!fc) return null;
  const valueAt = endMrr(data, cubed ? { ...sel, tiers: [] } : { ...sel, countries: [], tiers: [] });
  const base = cubed ? endMrr(data, sel) : valueAt;
  const extraUsers = Math.max(0, (fc.light_free_users * (targetPct - fc.light_free_conversion_pct)) / 100);
  const gain = extraUsers * valueAt.avgPaid;
  return {
    lightFreeUsers: fc.light_free_users,
    currentPct: fc.light_free_conversion_pct,
    heavyPct: fc.heavy_free_conversion_pct,
    monthly: false,
    extraUsers,
    avgPaid: valueAt.avgPaid,
    gain,
    share: base.mrr ? gain / base.mrr : null,
    followsFilters: !!cubed,
  };
}

export interface Market {
  code: string;
  name: string;
  users: number;
  paying: number;
  paidPct: number;
}

export interface MarketLever {
  markets: Market[];
  extraUsers: number;
  avgPaid: number;
  gain: number;
  share: number | null;
}

/** The `count` markets with the lowest paid share at the end month, each `points` higher. */
export function marketLever(data: DashboardData, sel: Selection, points: number, count = 2): MarketLever | null {
  if (!hasCubes(data)) return null;
  const base = endMrr(data, sel);
  const users = sumBy(select(data, 'users', sel), 'c', ['users'] as const);
  const paying = sumBy(select(data, 'mrr_level', { ...sel, dateRange: null }).filter((c) => c.month === base.end), 'c', ['paying'] as const);
  const names = countryNames(data);
  const markets = [...users.entries()]
    .filter(([, u]) => u.users > 0)
    .map(([code, u]) => {
      const p = paying.get(code)?.paying ?? 0;
      return { code, name: names.get(code) ?? code, users: u.users, paying: p, paidPct: (p / u.users) * 100 };
    })
    .sort((a, b) => a.paidPct - b.paidPct || a.name.localeCompare(b.name))
    .slice(0, count);
  const extraUsers = markets.reduce((a, m) => a + (m.users * points) / 100, 0);
  const gain = extraUsers * base.avgPaid;
  return { markets, extraUsers, avgPaid: base.avgPaid, gain, share: base.mrr ? gain / base.mrr : null };
}

export interface FraudLever {
  flaggedMrr: number;
  allMrr: number;
  share: number | null;
  end: string;
}

/** MRR from fraud-flagged users at the end month, among the selected countries and tiers. */
export function fraudLever(data: DashboardData, sel: Selection): FraudLever | null {
  if (!hasCubes(data)) return null;
  const everyone: Selection = { ...sel, population: 'all', dateRange: null };
  const end = endMonth(data, sel);
  const cells = select(data, 'mrr_level', everyone).filter((c) => c.month === end);
  const allMrr = total(cells, ['mrr'] as const).mrr;
  const flaggedMrr = total(cells.filter((c) => c.f === 1), ['mrr'] as const).mrr;
  return { flaggedMrr, allMrr, share: allMrr ? flaggedMrr / allMrr : null, end };
}
