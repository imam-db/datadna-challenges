// Shape of src/generated/data.json, written by analysis/scripts/05_dashboard_data.py. Shares are in percent.

/** A 95% confidence interval, low to high. */
export type CI = [number, number];
export interface Item { title: string; text: string }
/** k of n, as a percentage. */
export interface Share { n: number; k: number; pct: number; ci: CI }
export type Home = 'rent' | 'mortgage' | 'own';
export type RuleId = 'rent_share' | 'low_income' | 'short_job' | 'refinance' | 'medical' | 'improve' | 'grade_cut' | 'share_cut';

/** What refusing some loans would have avoided and cost. A good borrower is one who repaid. */
export interface Outcome {
  refused: number; refused_pct: number; avoided: number; avoided_pct: number; good_refused: number; good_pct: number; left: Share; amount_avoided: number; amount_good: number;
}

export interface DashboardData {
  meta: { loans: number; footer: string };
  short: Item[]; findings: Item[]; recommendations_short: Item[]; recommendations: Item[]; method: Item[]; caveats: Item[];
  /** Default rates by loan size, grade, purpose and home. */
  lines: {
    all: Share; by_share: { band: string; rent: Share; other: Share }[]; rent_over: Share; rent_26_30: Share; rent_26_30_good: Share; other_over: Share;
    grades: (Share & { grade: string })[]; good_grades: Share; weak_grades: Share; purposes: ({ purpose: string } & Record<Home, Share>)[]; homes: (Share & { home: string })[]; low_income: Share;
  };
  rules: {
    /** The rules in bit order; a cell is [bits, loans, defaults, amount, amount of defaults]. */
    order: RuleId[]; cells: [number, number, number, number, number][];
    profiles: { id: RuleId; loans: number; defaults: number; new: number; amount: number }[];
    narrow: Outcome; blunt: Outcome; grade_only: Outcome; share_only: Outcome; model: (Outcome & { top: number })[]; auc: number; good: number; bad: number; amount: number; amount_bad: number; total: number;
  };
  /** Interest paid against the interest needed to break even, with `lost` percent of a defaulted loan lost. */
  price: {
    lost: number;
    grades: { grade: string; rate: number; rate_after: number; before: Share; after: Share; need_before: number; need_after: number; need_before_40: number; need_after_40: number; need_after_80: number }[];
  };
  fairness: {
    /** Share of the good borrowers that the two cut-offs refuse, and the default rate of the whole group. */
    homes: (Share & { name: string; default: Share })[]; incomes: (Share & { name: string; default: Share })[];
    past: { grade: string; no: Share; yes: Share }[]; past_all: { no: Share; yes: Share }; past_ab: number; owners_refused: Share;
  };
  columns: {
    /** `ratio`: chi-square over its degrees of freedom, about 1 when a column says nothing about default. */
    columns: { name: string; added: boolean; ratio: number; p: number; low: number; high: number }[]; groups: (Share & { column: string; value: string })[];
    rows: number; missing_rate: number; missing_job: number; repeats: number; odd_age: number; odd_job: number; smallest_p: number;
  };
}
