// Shape of src/generated/data.json, written by analysis/scripts/06_dashboard_data.py.
export type Period = 'Pre-Reset' | 'Post-Reset';
/** A 95% confidence interval, low to high. */
export type CI = [number, number];

export interface Item {
  title: string;
  text: string;
}

export interface DashboardData {
  meta: { period: string; footer: string };
  kpis: {
    headcount: number;
    vol_turnover_last12_pct: number;
    store_pre_pct: number;
    store_post_pct: number;
    comparison_pre_pct: number;
    comparison_post_pct: number;
    did_pp: number;
    first_year_share_pct: number;
    absence_rate_pct: number;
    pay_gap_pct: number;
  };
  short: Item[];
  findings: Item[];
  recommendations_short: Item[];
  recommendations: Item[];
  method: Item[];
  caveats: Item[];
  reset: {
    by_site_type: { site_type: string; period: Period; leavers: number; avg_headcount: number; turnover_pct: number }[];
    by_group: Record<string, Record<Period, number>>;
    store_change_pp: number;
    comparison_change_pp: number;
    did_pp: number;
    did_ci: CI;
    monthly: { group: string; month: string; turnover_pct: number; rolling3_pct: number | null }[];
    per_store: { site: string; format: string; region: string; pre: number; post: number; change: number; headcount: number; leavers_pre: number; leavers_post: number }[];
    store_reasons: { reason: string; pre_n: number; post_n: number; pre_share: number; post_share: number; pre_rate: number; post_rate: number; cmp_pre_rate: number; cmp_post_rate: number }[];
    enps_by_group: { group: string; wave: string; responses: number; enps: number }[];
    questions: { group: string; wave: string; q_rota_hours: number; q_fair_pay: number; q_career: number; q_manager: number; q_wellbeing: number }[];
    store_enps_vs_turnover: { site: string; wave: string; responses: number; enps: number; months_after: number; turnover_next6_pct: number }[];
    store_enps_corr: Record<string, { stores: number; months_after: number; pearson_r: number; spearman_r: number; pearson_ci: CI }>;
    site_waves_under_10: number;
    value: { store_avg_headcount_post: number; store_leavers_post_per_year: number; expected_leavers_per_year: number; avoided_per_year: number; avoided_ci: CI; expected_rate_pct: number };
    requisitions_per_month: { site_type: string; pre: number; post: number; change_pct: number }[];
    store_pre_change_corr: number;
  };
  turnover: {
    tenure_at_exit: { band: string; leavers: number }[];
    first_year_share_pct: number;
    voluntary_leavers: number;
    first_year_share_by_site_type: Record<string, number>;
    first_year_by_source: { source: string; hires: number; resigned: number; rate_pct: number; ci: CI }[];
    first_year_cohort: { hires: number; rate_pct: number; from: string; to: string };
    first_year_by_source_stores: Record<string, { hires: number; rate_pct: number }>;
    by_age_band: { age_band: string; leavers: number; avg_headcount: number; turnover_pct: number }[];
    by_site_type_last12: { site_type: string; leavers: number; avg_headcount: number; turnover_pct: number }[];
    by_service_period: { group: string; service: string; pre: number; post: number }[];
    by_age_period: { group: string; age_band: string; pre: number; post: number }[];
    store_first_year_by_source_period: { source: string; pre: number; post: number; hc_rows_post: number }[];
    headcount_monthly: ({ month: string } & Record<string, number | string>)[];
  };
  recruitment: {
    median_days_to_fill: number;
    median_days_to_fill_external: number;
    time_to_fill_by_family: { job_family: string; filled: number; median_days: number; mean_days: number; median_days_external: number }[];
    by_source: { source: string; applications: number; screened: number; interviewed: number; offers: number; offers_accepted: number; acceptance_pct: number; median_days_to_fill: number; filled: number }[];
  };
  absence: {
    company_rate_pct: number;
    by_site_type: { site_type: string; rate_pct: number; days_lost: number; days_available: number }[];
    by_shift: { shift: string; rate_pct: number }[];
    by_site_type_shift: { site_type: string; shift: string; rate_pct: number; days_lost: number; days_available: number }[];
    by_quarter: { quarter: number; rate_pct: number }[];
    by_year_quarter: { year: number; quarter: number; rate_pct: number }[];
    reasons: { reason: string; spells: number; days_lost: number; share_pct: number }[];
    long_term_share_of_days_pct: number;
    long_term_share_of_spells_pct: number;
    by_site: { site: string; site_type: string; rate_pct: number }[];
  };
  pay: {
    snapshot: string;
    colleagues: number;
    women_pct: number;
    median_male: number;
    median_female: number;
    median_gap_pct: number;
    mean_gap_pct: number;
    by_grade: { grade: string; level: string; colleagues: number; women: number; men: number; women_pct: number; median_male: number | null; median_female: number | null; gap_pct: number | null }[];
    by_site_type_shift: { site_type: string; shift: string; women: number; men: number; women_pct: number; median_hourly: number }[];
    quartiles_women_pct: Record<string, number>;
    gap_with_equal_grade_mix_pct: number;
  };
  performance: {
    vol_by_rating: { rating: string; leavers: number; turnover_pct: number }[];
    vol_by_rating_period: { group: string; rating: string; pre: number; post: number }[];
    regretted: { group: string; period: string; top_leavers_per_year: number; top_share_of_rated_leavers_pct: number; top_share_of_rated_headcount_pct: number; top_turnover_pct: number; other_rated_turnover_pct: number }[];
    involuntary: {
      leavers: number;
      voluntary_leavers: number;
      by_site_type: { site_type: string; leavers: number; turnover_pct: number }[];
      by_period: { group: string; kind: string; pre: number; post: number }[];
      all_leaver_did_pp: number;
      reasons: { reason: string; leavers: number; stores: number; pre: number; post: number }[];
      reasons_by_rating: ({ reason: string } & Record<string, number | string>)[];
      failed_probation: { hires: number; failed: number; pct: number; by_source: { source: string; hires: number; failed: number; pct: number }[] };
    };
  };
}
