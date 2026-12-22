// Shape of src/generated/data.json, written by analysis/scripts/06_dashboard_data.py.

/** A 95% confidence interval, low to high. */
export type CI = [number, number];

export interface Item {
  title: string;
  text: string;
}

export type Phase = 'Pre-Pandemic' | 'Acute Pandemic' | 'Recovery' | 'Post-Pandemic';
export type ByPhase = { who_region: string } & Record<Phase, number>;

export interface DashboardData {
  meta: { period: string; countries: number; regions: number; footer: string };
  countries: { country: string; income_group: string; who_region: string; eu: boolean; regions: number }[];
  kpis: {
    icu_pre: number; icu_acute: number; ed_pre: number; ed_recovery: number; ed_post: number;
    elective_ratio: number; uk_vs_2019_2024: number; uk_to_eu_2024: number;
    spend_ratio: number; vacancy_ratio: number; burnout_peak_year: number; burnout_peak: number;
  };
  short: Item[];
  findings: Item[];
  recommendations_short: Item[];
  recommendations: Item[];
  method: Item[];
  caveats: Item[];
  shock: {
    by_phase: {
      phase: Phase; icu_occupancy_pct: number; ed_4hr_pct: number; respiratory_illness_pct: number; excess_mortality_per_100k: number;
      readmission_30d_pct: number; avg_length_of_stay_days: number; beds_per_1000: number;
    }[];
    quarters: { quarter: string; phase: Phase; icu: number; ed: number; respiratory: number; excess: number }[];
    excess_peak: { quarter: string; excess: number };
    slow_by_year: { year: number; beds: number; mortality: number }[];
    intervals: { ed_gap_post_pre: { value: number; ci: CI }; excess_post: { value: number; ci: CI } };
    excess_still_above: number;
    excess_by_country: { country: string; who_region: string; pre: number; acute: number; recovery: number; post: number }[];
    ed_lowest: { quarter: string; ed: number };
    icu_by_country: { country: string; who_region: string; pre: number; acute: number; recovery: number; post: number; change: number; peak_phase: Phase }[];
    icu_by_region: ByPhase[];
    ed_by_region: ByPhase[];
  };
  electives: {
    by_year: { year: number; wait: number }[];
    ratio_2021_2019: number; similar_band: number; similar_count: number; countries: number; at_least_1_5: number;
    western_pacific_range: [number, number]; others_range: [number, number];
    by_country: { country: string; who_region: string; w2019: number; w2021: number; ratio: number; similar: boolean }[];
    by_model: { model: string; countries: number; rise: number; now: number; rise_min: number; rise_max: number; names: string[] }[];
    beveridge_2024: { country: string; vs_2019: number }[];
    drivers: {
      measure: string; all: number; all_rank: number; all_no_uk: number; high: number; high_no_uk: number;
      all_ci: CI; all_no_uk_ci: CI; high_ci: CI; high_no_uk_ci: CI; all_n: number; all_no_uk_n: number; high_n: number; high_no_uk_n: number;
    }[];
    uk_to_eu_2024_ci: CI;
    drivers_scatter: { country: string; vacancy: number; recovery: number; high_income: boolean }[];
    nordic_de_quarters: { country: string; quarter: string; wait: number; vs_2019: number }[];
    nordic_de_h2_2022: { country: string; vs_2019: number }[];
    uk_eu_by_year: { year: number; uk: number; eu: number; uk_vs_2019: number; eu_vs_2019: number; uk_to_eu: number }[];
  };
  spending: {
    uk: number; eu: number; uk_to_eu: number; uk_to_eu_ci: CI;
    by_year: { year: number; uk: number; eu: number; uk_to_eu: number }[];
    growth_pct_a_year: { uk: number; eu: number };
    eu_countries: { country: string; spend: number }[];
    eu_below_uk: number;
  };
  workforce: {
    by_year: { year: number; burnout_index: number; vacancy_rate_pct: number; doctors_per_1000: number; nurses_per_1000: number; international_recruit_pct: number }[];
    burnout_peak: { year: number; burnout: number; rising_every_year: boolean };
    corr: { pooled: number; within_countries: number; pooled_ci: CI; within_countries_ci: CI; between_countries: number; r_squared: number; vacancy_per_burnout_point: number; intercept: number; points: number };
    points: { code: string; country: string; year: number; burnout: number; vacancy: number }[];
    uk_eu_vacancy: { uk: number; eu: number; ratio: number; ratio_ci: CI; by_year: { year: number; uk: number; eu: number; uk_to_eu: number }[] };
    burnout_uk_other_hi: { year: number; uk: number; other_high_income: number }[];
    burnout_change_2022_2024: { uk: number; other_high_income: number };
  };
  by_country: { weighting: { columns: string[]; rows: { measure: string; values: number[] }[] }; quarters: string[]; all: Profile; eu: Profile; countries: CountryProfile[] };
  disease: {
    years: number[];
    cvd: Trend[];
    diabetes: Trend[];
    cancer: { income_group: string; y2018: number; y2024: number; slope: number; pct_a_year: number; years: number[]; falls_every_year: boolean; rises_every_year: boolean }[];
  };
}

/** One cut (a country, all regions or the EU members) for the Countries tab. */
export interface Profile {
  phases: { phase: Phase; icu: number; ed: number; excess: number; respiratory: number }[];
  years: { year: number; wait: number; spend: number; burnout: number; vacancy: number }[];
  excess_quarters: number[];
  summary: {
    icu_change: number; ed_recovery: number; ed_post_gap: number; excess_post: number;
    wait_2021_2019: number; wait_2024_2019: number; spend: number; vacancy: number; burnout_2024: number;
  };
}

export interface CountryProfile extends Profile {
  country: string;
  who_region: string;
  income_group: string;
  model: string;
  eu: boolean;
  regions: number;
  /** 95% t intervals over the country's own regions. */
  ci: Record<'icu_change' | 'ed_recovery' | 'excess_post' | 'wait_2024_2019' | 'spend' | 'vacancy' | 'burnout_2024', [number, number]>;
}

export interface Trend {
  who_region: string;
  countries: number;
  y2018: number;
  y2024: number;
  slope: number;
  endpoint: number;
  years: number[];
}
