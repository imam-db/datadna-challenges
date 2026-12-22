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

/** Share of a normal distribution below z (Abramowitz and Stegun 7.1.26, good to about 1e-7). */
export function normalBelow(z: number): number {
  const x = Math.abs(z) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * x);
  const erf = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return z < 0 ? (1 - erf) / 2 : (1 + erf) / 2;
}

/**
 * How far chance alone can move a site: the 95% range of its average month over a year, and the months in twelve
 * that end in a loss. `monthSd` is the spread of a store's monthly profit around its own average.
 */
export function siteRange(profit: number, monthSd: number): { low: number; high: number; lossMonths: number } {
  const half = (1.96 * monthSd) / Math.sqrt(12);
  return { low: profit - half, high: profit + half, lossMonths: 12 * normalBelow(-profit / monthSd) };
}
