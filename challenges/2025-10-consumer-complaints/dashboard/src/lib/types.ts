// Shape of src/generated/data.json, written by analysis/scripts/05_dashboard_data.py. Shares are in percent.

/** A 95% confidence interval, low to high. */
export type CI = [number, number];
export interface Item { title: string; text: string }
/** k of n complaints, as a percentage. */
export interface Share { n: number; k: number; pct: number; ci: CI }
export interface Ratio { times: number; ci: CI }
export type MonthShare = Share & { month: string };
export type YearShare = Share & { year: number };
export interface Week { week: string; k: number; n: number; pct: number; limit: number; alarm: boolean }
export type Kind = 'account' | 'card' | 'other';

export interface DashboardData {
  meta: { period: string; footer: string };
  short: Item[]; findings: Item[]; recommendations_short: Item[]; recommendations: Item[]; method: Item[]; caveats: Item[];
  /** Bank accounts and cards that customers say someone else opened in their name. */
  fraud: {
    monthly: { month: string; account: number; card: number }[];
    /** Complaints a month, 2018–21 against March 2022 to June 2023. */
    rise: Record<'all' | Kind, Ratio & { before: number; now: number }>;
    /** `pct` of these cases against `other_pct` of the bank's other complaints. */
    states: (Ratio & { kind: 'account' | 'card'; state: string; n: number; pct: number; other_pct: number })[];
    answers: Record<Kind, Record<'money' | 'fixed' | 'none', Share>>;
    yearly: Record<string, number>; months_now: number; share_now: Share;
  };
  late: {
    monthly: MonthShare[]; weekly: Week[]; usual: Share; first_alarm: Week; peak_week: Week; peak_month: MonthShare;
    alarm_weeks: number; weeks_since: number; early_alarms: string[]; total: Share & { at_usual: number };
    waves: Record<'first' | 'second', Share>; products: { product: string; first: Share; second: Share; before: Share }[];
  };
  volume: {
    growth: { group: string; y2018: number; y2022: number }[]; total: Record<string, number>;
    benefit: { monthly: { month: string; n: number; all: number }[]; peak: number; peak_share: Share; california: Share; california_other: Share; before_per_month: number; peak_per_month: number };
    order: { daily: { day: string; n: number }[]; usual: number; peak: number; peak_day: string; extra: number; days: number };
    relief: { issues: { issue: string; money: Share; fixed: Share }[]; all: Share; years: YearShare[]; low_funds: YearShare[]; low_before: Share; low_after: Share; low_fees: Share };
  };
  source: {
    /** `ratio`: chi-square over its degrees of freedom, about 1 when two columns are unrelated. */
    tests: { name: string; invented: boolean; ratio: number; p: number }[];
    companies: { complaints: number; companies: number; chance: number }[]; days: { day: number; n: number }[]; mean_days: Record<'Yes' | 'No', number>;
    company_count: number; per_company: CI; share_link: number; match: { rows: number; wait: number; timely: number; first: string; last: string };
  };
}
