import type { DashboardData } from './lib/types';

/** Small, hand-made dataset: enough for every tab to render. */
export const FIXTURE: DashboardData = {
  headline_numbers: {
    total_sessions: 1000, total_listening_hours: 1234.5, total_session_revenue_usd: 99, skip_rate_pct: 12.9,
    new_artist_discovery_rate_pct: 7.8, total_users: 100, fraud_flagged_users: 50, fraud_pct: 50.2,
    tier_distribution: { Free: 30, Premium: 40, Family: 30 }, latest_total_mrr_usd: 8138.5,
    arpu_session_revenue_usd: 0.89, data_start: '2021-01-11', data_end: '2024-12-31',
  },
  fraud_impact: {
    total_users: 100, fraud_users: 50, fraud_rate_pct: 50.2, fraud_session_revenue: 60, fraud_session_revenue_pct: 67.7,
    total_current_mrr: 8138.5, fraud_current_mrr: 4031.77, fraud_mrr_pct: 49.5,
  },
  mrr_decomposition: Array.from({ length: 24 }, (_, i) => {
    const year = 2023 + Math.floor(i / 12);
    const month = String((i % 12) + 1).padStart(2, '0');
    return { year_month: `${year}-${month}`, net_new: 10, expansion: 5, contraction: -2, churned: -3, net_change: 10, cumulative_mrr: 100 * (i + 1) };
  }),
  cohort_retention: [
    { signup_quarter: '2023Q1', cohort_size: 50, retention_30d: 95, retention_90d: 90, retention_180d: 80, retention_365d: null, retention_730d: null },
    { signup_quarter: '2023Q2', cohort_size: 40, retention_30d: 94, retention_90d: 80, retention_180d: null, retention_365d: null, retention_730d: null },
  ],
  revenue_by_tier: [
    { subscription_tier: 'Free', sessions: 10, total_revenue: 1, avg_revenue_per_session: 0.1, avg_duration: 60, skip_rate: 0.2, unique_users: 5, revenue_share_pct: 30, session_share_pct: 30, arpu: 0.3 },
    { subscription_tier: 'Premium', sessions: 20, total_revenue: 2, avg_revenue_per_session: 0.1, avg_duration: 90, skip_rate: 0.1, unique_users: 6, revenue_share_pct: 42, session_share_pct: 43, arpu: 0.55 },
  ],
  engagement_by_country: [
    { country_code: 'FR', country_name: 'France', sessions: 10 },
    { country_code: 'JP', country_name: 'Japan', sessions: 8 },
  ],
  monthly_churn: [
    { year_month: '2023-11', churn_count: 5, revenue_lost: -10 },
    { year_month: '2023-12', churn_count: 9, revenue_lost: -20 },
  ],
  engagement_by_tier: [
    { subscription_tier: 'Free', unique_users: 10, sessions_per_user: 77, hours_per_user: 1.7, avg_duration: 78, skip_rate: 0.2, discovery_rate: 0.07 },
    { subscription_tier: 'Premium', unique_users: 12, sessions_per_user: 149, hours_per_user: 4, avg_duration: 91, skip_rate: 0.1, discovery_rate: 0.08 },
  ],
  _narratives: {
    meta: { period: '2021-01-11 → 2024-12-31', scope: '100 users', data: 'x' },
    sections: { executive: { title: 'Executive Summary', headline: 'Executive Summary', summary: 'Half the platform is bots.' } },
    top_3_findings: [{ raw: '**Finding one.** Details one.', title: 'Finding one.', body: 'Details one.' }],
    top_3_recommendations: [{ raw: '**Do one thing.** Because.', title: 'Do one thing.', body: 'Because.' }],
    short_findings: [{ raw: '**Finding one.** Short.', title: 'Finding one.', body: 'Short.' }],
    short_recommendations: [{ raw: '**Do one thing.** Short.', title: 'Do one thing.', body: 'Short.' }],
    headline_table: [],
  },
};
