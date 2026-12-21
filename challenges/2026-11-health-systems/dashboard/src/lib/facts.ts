// Numbers quoted in the chart descriptions, read from the data so the text cannot drift from the charts.
import type { DashboardData, Phase } from './types';

const find = <T,>(xs: T[], pred: (x: T) => boolean): T => {
  const x = xs.find(pred);
  if (!x) throw new Error('facts: value missing from the dashboard data');
  return x;
};
const NUMBER_WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
/** Numbers up to ten as words, as in the rest of the text. */
export const words = (n: number) => NUMBER_WORDS[n] ?? String(n);
/** "A, B and C". */
export const listOf = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

export function facts(d: DashboardData) {
  const phase = (p: Phase) => find(d.shock.by_phase, (x) => x.phase === p);
  const icu = [...d.shock.icu_by_country].sort((a, b) => a.change - b.change);
  const recoveryPeak = icu.filter((x) => x.peak_phase === 'Recovery');
  const e = d.electives;
  const ratio = (c: string) => find(e.by_country, (x) => x.country === c).ratio;
  const highest = [...e.by_country].sort((a, b) => b.ratio - a.ratio)[0];
  const h2 = e.nordic_de_h2_2022.map((x) => x.vs_2019);
  const ukEu = (y: number) => find(e.uk_eu_by_year, (x) => x.year === y);
  const w = d.workforce;
  const wy = (y: number) => find(w.by_year, (x) => x.year === y);
  const years = w.by_year.map((x) => x.year);
  const vac = (y: number) => find(w.uk_eu_vacancy.by_year, (x) => x.year === y);
  const burn = (y: number) => find(w.burnout_uk_other_hi, (x) => x.year === y);
  const slopes = (rows: typeof d.disease.cvd) => rows.map((x) => x.slope);
  const cancer = (g: string) => find(d.disease.cancer, (x) => x.income_group === g);
  const ukSpendRatios = d.spending.by_year.map((x) => x.uk_to_eu);
  return {
    pre: phase('Pre-Pandemic'), acute: phase('Acute Pandemic'), recovery: phase('Recovery'), post: phase('Post-Pandemic'),
    icuSmallest: icu[0], icuLargest: icu[icu.length - 1],
    recoveryPeak: recoveryPeak.map((x) => x.country),
    respiratoryRisePct: (phase('Acute Pandemic').respiratory_illness_pct / phase('Pre-Pandemic').respiratory_illness_pct - 1) * 100,
    edLowest: d.shock.ed_lowest,
    ratioFrance: ratio('France'), highest,
    h2Min: Math.min(...h2), h2Max: Math.max(...h2),
    uk2019: ukEu(2019), uk2021: ukEu(2021), uk2022: ukEu(2022), uk2023: ukEu(2023), uk2024: ukEu(2024),
    firstYear: years[0], lastYear: years[years.length - 1],
    burnoutFirst: wy(years[0]).burnout_index, burnoutLast: wy(years[years.length - 1]).burnout_index,
    vacancyPeak: [...w.by_year].sort((a, b) => b.vacancy_rate_pct - a.vacancy_rate_pct)[0],
    doctors: [wy(years[0]).doctors_per_1000, wy(years[years.length - 1]).doctors_per_1000],
    nurses: [wy(years[0]).nurses_per_1000, wy(years[years.length - 1]).nurses_per_1000],
    vacancyRatioFirst: vac(years[0]).uk_to_eu, vacancyRatioLast: vac(years[years.length - 1]).uk_to_eu,
    burnUk2022: burn(2022).uk, burnUk2024: burn(2024).uk, burnHi2022: burn(2022).other_high_income, burnHi2024: burn(2024).other_high_income,
    cvdSlopeMin: Math.min(...slopes(d.disease.cvd)), cvdSlopeMax: Math.max(...slopes(d.disease.cvd)),
    diaSlopeMin: Math.min(...slopes(d.disease.diabetes)), diaSlopeMax: Math.max(...slopes(d.disease.diabetes)),
    cancerHigh: cancer('High income'), cancerLow: cancer('Low income'),
    spendRatioMin: Math.min(...ukSpendRatios), spendRatioMax: Math.max(...ukSpendRatios),
    cheapestEu: [...d.spending.eu_countries].sort((a, b) => a.spend - b.spend).slice(0, d.spending.eu_below_uk).map((x) => x.country),
    euRange: [Math.min(...d.spending.eu_countries.map((x) => x.spend)), Math.max(...d.spending.eu_countries.map((x) => x.spend))],
    excessUk: find(d.shock.excess_by_country, (x) => x.country === 'United Kingdom').post,
    excessUkRank: [...d.shock.excess_by_country].sort((a, b) => b.post - a.post).findIndex((x) => x.country === 'United Kingdom') + 1,
    excessHighest: [...d.shock.excess_by_country].sort((a, b) => b.post - a.post)[0],
    excessBelow: d.shock.excess_by_country.filter((x) => x.post < 0).map((x) => x.country),
    excessLast: d.shock.quarters[d.shock.quarters.length - 1],
    beveridgeFastest: [...d.electives.beveridge_2024].sort((a, b) => a.vs_2019 - b.vs_2019)[0],
    beveridgeUk: find(d.electives.beveridge_2024, (x) => x.country === 'United Kingdom').vs_2019,
    regionsMax: Math.max(...d.countries.map((x) => x.regions)),
    regionsMaxCountries: d.countries.filter((x) => x.regions === Math.max(...d.countries.map((c) => c.regions))).map((x) => x.country),
  };
}
