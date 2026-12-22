import type { Narratives } from '../../scripts/findings-parser.mjs';
import type { Row } from './filters';

export type { Narratives };

export interface MrrRow extends Row {
  year_month: string;
  net_new: number;
  expansion: number;
  contraction: number;
  churned: number;
  net_change: number;
  cumulative_mrr: number;
}
export interface RevenueTierRow extends Row {
  subscription_tier: string;
  sessions: number;
  total_revenue: number;
  avg_revenue_per_session: number;
  avg_duration: number;
  skip_rate: number; // 0-1
  unique_users: number;
  revenue_share_pct: number;
  session_share_pct: number;
  arpu: number;
}
export interface RevenueCountryRow extends Row {
  country_code: string;
  country_name: string;
  total_revenue: number;
  unique_users: number;
  revenue_share_pct: number;
  arpu: number;
}
export interface MrrCountryRow extends Row {
  country_code: string;
  country_name: string;
  total_mrr: number;
  paying_users: number;
  mrr_share_pct: number;
}
export interface CohortRow extends Row {
  signup_quarter: string;
  cohort_size: number;
  retention_30d: number | null;
  retention_90d: number | null;
  retention_180d: number | null;
  retention_365d: number | null;
  retention_730d: number | null;
}
export interface HourlyFraudRow extends Row {
  hour: number;
  non_fraud: number;
  fraud: number;
  total: number;
  fraud_pct: number;
}
export interface HeadlineNumbers {
  total_sessions: number;
  total_listening_hours: number;
  total_session_revenue_usd: number;
  skip_rate_pct: number;
  new_artist_discovery_rate_pct: number;
  total_users: number;
  fraud_flagged_users: number;
  fraud_pct: number;
  tier_distribution: Record<string, number>;
  latest_total_mrr_usd: number;
  arpu_session_revenue_usd: number;
  data_start: string;
  data_end: string;
  [key: string]: unknown;
}
export interface FraudImpact {
  total_users: number;
  fraud_users: number;
  fraud_rate_pct: number;
  fraud_session_revenue: number;
  fraud_session_revenue_pct: number;
  total_current_mrr: number;
  fraud_current_mrr: number;
  fraud_mrr_pct: number;
}
export interface FreeConversion {
  heavy_free_conversion_pct: number;
  light_free_conversion_pct: number;
  heavy_threshold_sessions: number;
  heavy_free_users: number;
  light_free_users: number;
}
export type PreChurnBehavior = Record<
  string,
  { sessions_per_user: number; avg_duration_sec: number; skip_rate_pct: number; avg_revenue_per_user: number; unique_users: number }
>;
export type GenreCountryOverindex = Record<string, Record<string, number>>;

/** Shape of src/generated/data.json. Datasets can be absent in tests, so everything but the core is optional. */
export interface DashboardData {
  headline_numbers?: HeadlineNumbers;
  fraud_impact?: FraudImpact;
  free_conversion?: FreeConversion;
  genre_country_overindex?: GenreCountryOverindex;
  pre_churn_behavior?: PreChurnBehavior;
  /** 95% intervals behind recommendation 2 (analysis/scripts/11_cancellation_intervals.py). */
  cancellation_intervals?: Record<
    'change_vs_before_90_180_pct' | 'change_vs_never_cancelled_pct' | 'mrr_lost_per_month' | 'mrr_not_back_per_month' | 'missed_per_cancellation' | 'kept_after_year_at_25pct',
    { value: number; ci: [number, number] }
  > & { came_back: { value: number; of: number; not_back: number; pct: number; ci: [number, number] } };
  distributions?: Record<string, Record<string, number>>;
  null_report?: Record<string, Record<string, number>>;
  table_shapes?: Record<string, { rows: number; cols: number }>;

  mrr_decomposition?: MrrRow[];
  revenue_by_tier?: RevenueTierRow[];
  revenue_by_country?: RevenueCountryRow[];
  mrr_by_country?: MrrCountryRow[];
  cohort_retention?: CohortRow[];
  monthly_churn?: Row[];
  hourly_patterns?: Row[];
  daily_patterns?: Row[];
  monthly_trends?: Row[];
  skip_by_genre?: Row[];
  engagement_by_tier?: Row[];
  engagement_by_country?: Row[];
  artist_performance?: Row[];
  track_performance?: Row[];
  genre_performance?: Row[];
  algo_vs_nonalgo?: Row[];
  playlist_performance?: Row[];
  track_release_year_perf?: Row[];
  tier_by_country?: Row[];
  tier_by_age?: Row[];
  ltv_by_tier?: Row[];
  ltv_by_country?: Row[];
  ltv_by_age?: Row[];
  tier_migration_matrix?: Row[];
  churn_by_engagement?: Row[];
  fraud_behavior_comparison?: Row[];
  hourly_fraud?: HourlyFraudRow[];
  fraud_by_country?: Row[];
  fraud_by_tier?: Row[];
  fraud_by_age?: Row[];
  device_fraud?: Row[];
  /** Aggregate derived by scripts/build-data.mjs from the per-user flags file. */
  red_flag_summary?: Row[];

  _narratives?: Narratives;
  _manifest?: Record<string, number>;
  /** The same datasets without fraud-flagged users; no fraud datasets and no fraud_* headline fields. */
  non_fraud?: Omit<DashboardData, 'non_fraud' | '_narratives' | '_manifest' | 'cubes' | '_population'>;
  /** Filter cubes (ADR 0005). */
  cubes?: Partial<Record<import('./cubes').CubeName, import('./cubes').CubeData>> & {
    _meta?: {
      data_end?: string;
      /** Sessions from which a Free listener counts as heavy, per population. */
      heavy_threshold?: { all?: number; genuine?: number };
      /** Names of the early-engagement quartiles, in order (cube keys e/eg are their index). */
      engagement_buckets?: string[];
    };
  };
  /** Set by the app: 'genuine' when this view excludes fraud-flagged users. */
  _population?: 'all' | 'genuine';
}
