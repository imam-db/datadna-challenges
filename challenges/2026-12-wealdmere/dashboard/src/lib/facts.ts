// Numbers quoted in the chart descriptions, read from the data so the text cannot drift from the charts.
import type { DashboardData } from './types';

const find = <T,>(xs: T[], pred: (x: T) => boolean): T => {
  const x = xs.find(pred);
  if (!x) throw new Error('facts: value missing from the dashboard data');
  return x;
};
const NUMBER_WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
/** Numbers up to ten as words, as in the rest of the text. */
export const words = (n: number) => NUMBER_WORDS[n] ?? String(n);

export function facts(d: DashboardData) {
  const stores = d.reset.per_store;
  const storeEnps = (w: string) => find(d.reset.enps_by_group, (x) => x.group === 'Store' && x.wave === w).enps;
  const reason = (r: string) => find(d.reset.store_reasons, (x) => x.reason === r);
  const age = (band: string) => find(d.turnover.by_age_band, (x) => x.age_band === band).turnover_pct;
  const external = d.recruitment.by_source.filter((x) => x.source !== 'Internal');
  const referral = find(external, (x) => x.source === 'Employee Referral');
  const others = external.filter((x) => x.source !== 'Employee Referral');
  const shift = (t: string, s: string) => find(d.absence.by_site_type_shift, (x) => x.site_type === t && x.shift === s).rate_pct;
  const grade = (g: string) => find(d.pay.by_grade, (x) => x.grade === g);
  const senior = d.pay.by_grade.filter((x) => ['G5', 'G6', 'G7', 'G8'].includes(x.grade));
  const dc = d.pay.by_site_type_shift.filter((x) => x.site_type === 'Distribution Centre');
  const service = (g: string, s: string) => find(d.turnover.by_service_period, (x) => x.group === g && x.service === s);
  const agePeriod = (g: string, band: string) => find(d.turnover.by_age_period, (x) => x.group === g && x.age_band === band);
  const source = (s: string) => find(d.turnover.first_year_by_source, (x) => x.source === s);
  const storeReq = find(d.reset.requisitions_per_month, (x) => x.site_type === 'Store');
  const fam = d.recruitment.time_to_fill_by_family;
  const q = (w: string) => find(d.reset.questions, (x) => x.group === 'Store' && x.wave === w);
  const qBefore = q('October 2024');
  const qAfter = q('June 2026');
  return {
    rotaBefore: qBefore.q_rota_hours, rotaAfter: qAfter.q_rota_hours,
    payBefore: qBefore.q_fair_pay, payAfter: qAfter.q_fair_pay,
    careerBefore: qBefore.q_career, careerAfter: qAfter.q_career,
    preChangeCorr: d.reset.store_pre_change_corr,
    storesFell: stores.filter((s) => s.change < 0).length,
    storesRose: stores.filter((s) => s.change > 0).length,
    storeCount: stores.length,
    enpsBefore: storeEnps('October 2024'),
    enpsAfter: storeEnps('October 2025'),
    payPre: reason('Pay').pre_rate,
    payPost: reason('Pay').post_rate,
    hoursPre: reason('Hours and Scheduling').pre_rate,
    hoursPost: reason('Hours and Scheduling').post_rate,
    careerShareBefore: reason('Career Progression').pre_share,
    careerShareAfter: reason('Career Progression').post_share,
    underThreeMonths: d.turnover.tenure_at_exit[0].leavers,
    age1824: age('18-24'),
    age2534: age('25-34'),
    referral: source('Employee Referral'),
    jobBoard: source('Job Board'),
    referralAcceptance: referral.acceptance_pct,
    otherAcceptanceMin: Math.min(...others.map((x) => x.acceptance_pct)),
    otherAcceptanceMax: Math.max(...others.map((x) => x.acceptance_pct)),
    fillDaysMin: Math.min(...external.map((x) => x.median_days_to_fill)),
    fillDaysMax: Math.max(...external.map((x) => x.median_days_to_fill)),
    fastestFamily: fam[0],
    slowestFamily: fam[fam.length - 1],
    dcNight: shift('Distribution Centre', 'Night'),
    headOffice: shift('Head Office', 'Day'),
    womenG1: grade('G1').women_pct,
    womenSeniorPct: (senior.reduce((s, x) => s + x.women, 0) / senior.reduce((s, x) => s + x.colleagues, 0)) * 100,
    menAtDcPct: (dc.reduce((s, x) => s + x.men, 0) / dc.reduce((s, x) => s + x.men + x.women, 0)) * 100,
    maxGradeGap: Math.max(...d.pay.by_grade.map((x) => x.gap_pct ?? -Infinity)),
    storeFirstYear: service('Stores', 'First year'),
    cmpFirstYear: service('Comparison sites', 'First year'),
    store1824: agePeriod('Stores', '18-24'),
    cmp1824: agePeriod('Comparison sites', '18-24'),
    storeRequisitions: storeReq,
    storeTop: {
      pre: find(d.performance.regretted, (x) => x.group === 'Stores' && x.period === 'Pre-Reset'),
      post: find(d.performance.regretted, (x) => x.group === 'Stores' && x.period === 'Post-Reset'),
    },
    storeInvoluntary: find(d.performance.involuntary.by_period, (x) => x.group === 'Stores' && x.kind === 'Involuntary'),
    ratedMin: Math.min(...d.performance.vol_by_rating.filter((x) => x.rating !== 'Not Yet Rated').map((x) => x.turnover_pct)),
    ratedMax: Math.max(...d.performance.vol_by_rating.filter((x) => x.rating !== 'Not Yet Rated').map((x) => x.turnover_pct)),
    notYetRated: find(d.performance.vol_by_rating, (x) => x.rating === 'Not Yet Rated').turnover_pct,
  };
}
