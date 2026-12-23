// Shape of src/generated/data.json, written by analysis/scripts/05_dashboard_data.py.

/** A 95% confidence interval, low to high. */
export type CI = [number, number];

export interface Item {
  title: string;
  text: string;
}

/** Averages per store and month, in pounds; margin in percent of sales. */
export interface Totals {
  stores: number; margin: number; revenue: number; cogs: number; rent: number; staffing: number; redemption: number; profit: number;
  loss_months_pct: number; sqft: number; footfall: number;
}

export interface Store {
  store: string; region: string; format: string; state: string;
  /** `left`: sales less cost of goods and rewards. */
  revenue: number; left: number; rent: number; staffing: number; profit: number; ci: CI; margin: number; loss_months: number;
  /** Average monthly profit in each of the eight quarters. */
  quarters: number[];
  revenue_2023: number; revenue_2024: number; change: number; change_ci: CI;
}

export interface Region extends Totals { region: string; ci: CI; loss: number; months: number }
export interface Spread { sd: number; noise_sd: number; share: number; f: number; repeat_r: number }
export interface Link { per_10pt: number; intercept: number; ci: CI; r: number; r_ci: CI }
export interface Day { rows: number; revenue: number; ci: CI; hours: number; staff: number; per_hour: number }
export interface Mix { espresso: number; filter: number; food: number; beans: number }

export interface DashboardData {
  meta: { period: string; stores: number; footer: string };
  short: Item[]; findings: Item[]; recommendations_short: Item[]; recommendations: Item[]; method: Item[]; caveats: Item[];
  stores: {
    estate: Totals & { ci: CI; revenue_total: number; profit_total: number };
    by_year: (Totals & { year: number })[];
    by_format: (Totals & { format: string; ci?: CI })[];
    regions: Region[];
    london_rest: { london: Totals; rest: Totals; rest_ci: CI };
    /** Lowest average profit first. */
    stores: Store[];
    spread: Record<'revenue' | 'rent' | 'staffing' | 'profit', Spread>;
    drivers: {
      fixed_slope: number; fixed_intercept: number; fixed_slope_ci: CI; fixed_r2: number;
      rent_revenue_r: number; rent_revenue_r_ci: CI; staff_revenue_r: number; staff_revenue_r_ci: CI; sd_rent: number; sd_staffing: number;
    };
    /** Percent of the differences in profit that comes from each part; adds up to 100. */
    split: { left: number; rent: number; staffing: number };
    quarter_average: { quarter: string; profit: number }[];
    quarters: (Totals & { group: string; ci: CI; fixed: number })[];
    site: { revenue: number; left_pct: number; contribution: number; month_sd: number; ceiling_20: number; ceiling_0: number; over_20: number; profit_sd: number; loss_months_predicted: number; year_sd: number; year_sd_expected: number };
    staffing_gap: { median: number; stores: number; saving_year: number; revenue_high: number; revenue_other: number };
    year_change: { clear: string[]; expected_by_chance: number };
    status_months: { status: string; months: number }[];
    labels: { differ: number; rows: number };
    review: string[];
    /** What the decision and the store reviews are worth, in pounds; `_year` a year, the rest a month. */
    actions: { london_fixed: number; london_profit: number; limit_profit: number; site_year: number; review_year: number; review_ci: CI };
  };
  loyalty: {
    links: Record<'member_share' | 'revenue' | 'profit' | 'basket' | 'redemption', Link>;
    programme: {
      cost: number; cost_store_month: number; cost_pct_revenue: number; cost_pct_profit: number; member_spend: number; member_share: number; gross_margin: number;
      break_even_sales: number; break_even_member_pct: number; break_even_revenue_pct: number; need_per_10pt: number; net_contribution: number;
    };
    by_format: { format: string; stores: number; adoption: number; member_share: number }[];
    by_region: { region: string; stores: number; adoption: number; min: number; max: number }[];
    groups: { group: string; stores: number; adoption: number; revenue: number; ci: CI; basket: number; profit: number }[];
    points: { store: string; adoption: number; member_share: number; revenue: number; basket: number; profit: number; format: string }[];
    basket: number;
  };
  mix: {
    total: Mix;
    quarters: (Mix & { quarter: string; rows: number })[];
    by_format: (Mix & { format: string; rows: number })[];
    trend: { stream: string; share: number; ci: CI; y2023: number; y2024: number; per_year: number; per_year_ci: CI }[];
    categories: { category: string; products: number; margin: number; min: number; max: number; price: number; profit_unit: number }[];
  };
  calendar: {
    week: (Day & { day: string })[];
    weekend: { weekday: Day; weekend: Day; ratio: number; ratio_ci: CI; hours_ratio: number; hours_ratio_ci: CI };
    bank: { format: string; rows: number; revenue: number; usual: number; ratio: number; ci: CI; hours: number }[];
    types: (Day & { type: string })[];
    months: { month: string; revenue: number; profit: number }[];
    season: {
      repeat_r_profit: number; repeat_r_revenue: number; sd_profit: number; noise_profit: number; mean_profit: number;
      best: string; worst: string; best_profit: number; worst_profit: number; band: CI; outside: number;
    };
    hours: { weekday_per_hour: number; weekend_per_hour: number; weekend_hours_at_weekday_rate: number; weekend_hours: number; cut_pct: number; r_day: number; saving_half_year: number; saving_half_ci: CI };
    sample: { rows: number; store_days: number; repeats: number; possible: number };
  };
}
