// The rule tester: which loans a set of rules refuses, from totals by combination of rules (no loan rows needed).
import type { DashboardData, RuleId } from './types';

/** `short` fits a chart axis on a phone. */
export const RULES: Record<RuleId, { short: string; long: string }> = {
  rent_share: { short: 'Large, rents', long: 'Renter, loan over 30% of a year’s income' },
  low_income: { short: 'Large, low income', long: 'Income under $20,000, loan over 15% of it' },
  short_job: { short: 'New job, rents', long: 'Grade D to G, renter, under 3 years in the job' },
  refinance: { short: 'Refinancing', long: 'Grade D to G, to refinance debt, home not owned outright' },
  medical: { short: 'Medical', long: 'Grade D to G, medical loan, home with a mortgage' },
  improve: { short: 'Home improvement', long: 'Renter, home improvement, income under $35,000' },
  grade_cut: { short: 'Grades D to G', long: 'Every loan of grade D to G' },
  share_cut: { short: 'Over 30%', long: 'Every loan over 30% of a year’s income' },
};
export const PROFILES: RuleId[] = ['rent_share', 'low_income', 'short_job', 'refinance', 'medical', 'improve'];
export const CUTOFFS: RuleId[] = ['grade_cut', 'share_cut'];

export interface Tested { refused: number; avoided: number; avoidedPct: number; goodRefused: number; goodPct: number; leftPct: number | null; amountAvoided: number; amountGood: number }

export function test(rules: DashboardData['rules'], on: readonly RuleId[]): Tested {
  const mask = on.reduce((m, id) => m | (1 << rules.order.indexOf(id)), 0);
  let refused = 0, avoided = 0, amount = 0, amountAvoided = 0;
  for (const [bits, n, bad, a, aBad] of rules.cells) {
    if (!(bits & mask)) continue;
    refused += n; avoided += bad; amount += a; amountAvoided += aBad;
  }
  const left = rules.total - refused;
  return {
    refused, avoided, avoidedPct: (avoided / rules.bad) * 100, goodRefused: refused - avoided, goodPct: ((refused - avoided) / rules.good) * 100,
    leftPct: left > 0 ? ((rules.bad - avoided) / left) * 100 : null, amountAvoided, amountGood: amount - amountAvoided,
  };
}
