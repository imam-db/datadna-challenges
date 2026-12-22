// One store against the average store (docs/specs/2026-10-sunrise-coffee.md).
import type { DashboardData, Store } from './types';

export interface Part {
  key: 'left' | 'rent' | 'staffing';
  name: string;
  /** What this part adds to profit a month, against the average store. */
  effect: number;
}

/** Profit is what is left of sales, less rent, less staffing, so the three effects add up to the difference in profit. */
export function parts(d: DashboardData, s: Store): Part[] {
  const e = d.stores.estate;
  return [
    { key: 'left', name: 'Sales', effect: s.left - (e.revenue - e.cogs - e.redemption) },
    { key: 'rent', name: 'Rent', effect: e.rent - s.rent },
    { key: 'staffing', name: 'Staffing', effect: e.staffing - s.staffing },
  ];
}

/** Above or below the average store only when the average lies outside the store's own 95% interval. */
export function versus(d: DashboardData, s: Store): 'above' | 'below' | 'unclear' {
  const avg = d.stores.estate.profit;
  return avg < s.ci[0] ? 'above' : avg > s.ci[1] ? 'below' : 'unclear';
}

/** The part that moves profit most in the direction the store differs. */
export function mainPart(d: DashboardData, s: Store): Part {
  const sign = Math.sign(s.profit - d.stores.estate.profit) || 1;
  return parts(d, s).reduce((a, b) => (sign * b.effect > sign * a.effect ? b : a));
}

const ordinal = (n: number) => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th')}`;

/** "highest of 60", "3rd lowest of 60" */
export function rank(d: DashboardData, s: Store, key: 'rent' | 'staffing'): string {
  const all = d.stores.stores;
  const above = all.filter((x) => x[key] > s[key]).length + 1;
  const below = all.filter((x) => x[key] < s[key]).length + 1;
  const [n, word] = above <= below ? [above, 'highest'] : [below, 'lowest'];
  return `${n === 1 ? '' : `${ordinal(n)} `}${word} of ${all.length}`;
}
