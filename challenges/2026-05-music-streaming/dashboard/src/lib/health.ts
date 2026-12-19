/** Health scorecard: threshold classifiers and the five scorecard entries. */
import type { CohortRow, DashboardData } from './types';

export type Status = 'green' | 'amber' | 'red' | 'unknown';

const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** Fraud-flagged user share in percent (0-100): >25 red, 10-25 amber, <10 green. */
export function classifyFraudRisk(pct: number): Status {
  if (!finite(pct)) return 'unknown';
  if (pct > 25) return 'red';
  if (pct >= 10) return 'amber';
  return 'green';
}

/** 90-day cohort retention in percent (0-100): >=85 green, 70-85 amber, <70 red. */
export function classifyRetention(pct: number): Status {
  if (!finite(pct)) return 'unknown';
  if (pct >= 85) return 'green';
  if (pct >= 70) return 'amber';
  return 'red';
}

/** Year-over-year MRR growth in percent: >=20 green, 0-20 amber, <0 red. (Thresholds chosen here; the spec only defines two.) */
export function classifyGrowth(pct: number): Status {
  if (!finite(pct)) return 'unknown';
  if (pct >= 20) return 'green';
  if (pct >= 0) return 'amber';
  return 'red';
}

/** Skip rate in percent: <15 green, 15-25 amber, >25 red. */
export function classifyEngagement(skipPct: number): Status {
  if (!finite(skipPct)) return 'unknown';
  if (skipPct < 15) return 'green';
  if (skipPct <= 25) return 'amber';
  return 'red';
}

/** New-artist discovery rate in percent: >=10 green, 5-10 amber, <5 red. */
export function classifyContent(discoveryPct: number): Status {
  if (!finite(discoveryPct)) return 'unknown';
  if (discoveryPct >= 10) return 'green';
  if (discoveryPct >= 5) return 'amber';
  return 'red';
}

/** Mean 90-day retention over cohorts that have a value. */
export function meanRetention90(cohorts: CohortRow[] | undefined): number {
  const vals = (cohorts ?? []).map((c) => c.retention_90d).filter(finite);
  return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : NaN;
}

/** Cumulative MRR at the last month vs twelve months earlier, in percent. */
export function mrrGrowthYoY(rows: { cumulative_mrr: number }[] | undefined): number {
  if (!rows || rows.length < 13) return NaN;
  const last = rows[rows.length - 1].cumulative_mrr;
  const prev = rows[rows.length - 13].cumulative_mrr;
  return prev > 0 ? ((last - prev) / prev) * 100 : NaN;
}

export interface ScorecardEntry {
  key: string;
  label: string;
  status: Status;
  value: string;
  detail: string;
  /** The thresholds the status comes from, in words. */
  thresholds: string;
}

export interface ScorecardValues { growth: number; retention: number; skip: number; discovery: number; fraud: number }

/** The five entries; `values` (from the filter cubes) replaces the whole-dataset numbers when given. */
export function buildScorecard(data: DashboardData, values?: ScorecardValues): ScorecardEntry[] {
  const growth = values?.growth ?? mrrGrowthYoY(data.mrr_decomposition);
  const retention = values?.retention ?? meanRetention90(data.cohort_retention);
  const skip = values?.skip ?? data.headline_numbers?.skip_rate_pct ?? NaN;
  const discovery = values?.discovery ?? data.headline_numbers?.new_artist_discovery_rate_pct ?? NaN;
  const fraud = values?.fraud ?? data.headline_numbers?.fraud_pct ?? data.fraud_impact?.fraud_rate_pct ?? NaN;
  const fmt = (v: number) => (finite(v) ? `${v.toFixed(1)}%` : '—');
  return [
    { key: 'growth', label: 'Revenue growth', status: classifyGrowth(growth), value: fmt(growth), detail: 'MRR, last 12 months', thresholds: 'Healthy ≥ 20%, at risk < 0%' },
    { key: 'retention', label: 'Retention', status: classifyRetention(retention), value: fmt(retention), detail: '90-day, mean of cohorts', thresholds: 'Healthy ≥ 85%, at risk < 70%' },
    { key: 'engagement', label: 'Engagement', status: classifyEngagement(skip), value: fmt(skip), detail: 'Skip rate', thresholds: 'Healthy < 15%, at risk > 25%' },
    { key: 'content', label: 'Content health', status: classifyContent(discovery), value: fmt(discovery), detail: 'New-artist discovery', thresholds: 'Healthy ≥ 10%, at risk < 5%' },
    { key: 'fraud', label: 'Fraud risk', status: classifyFraudRisk(fraud), value: fmt(fraud), detail: 'Fraud-flagged users', thresholds: 'Healthy < 10%, at risk > 25%' },
  ];
}
