// The new-site calculator (docs/specs/2026-10-sunrise-coffee.md): what a store earns at a given rent, staffing cost and sales.

export interface Site {
  revenue: number;
  rent: number;
  staffing: number;
}

export interface SiteResult {
  profit: number;
  /** Percent of sales. */
  margin: number;
  /** Monthly sales at which profit is zero. */
  breakEven: number;
  /** Rent that would leave a 20% margin at these sales and staffing; zero when no rent would. */
  rentFor20: number;
}

/** `leftPct`: what is left of sales after cost of goods and loyalty rewards, in percent. */
export function siteResult({ revenue, rent, staffing }: Site, leftPct: number): SiteResult {
  const left = leftPct / 100;
  const profit = revenue * left - rent - staffing;
  return {
    profit,
    margin: revenue > 0 ? (profit / revenue) * 100 : 0,
    breakEven: (rent + staffing) / left,
    rentFor20: Math.max(0, revenue * (left - 0.2) - staffing),
  };
}
