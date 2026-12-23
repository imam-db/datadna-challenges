import { ChartCard, DataTable, Kpi } from '../components/Card';
import { Decision } from '../components/Decision';
import { MoreDetail } from '../components/MoreDetail';
import { facts, listOf } from '../lib/facts';
import type { DashboardData, Item } from '../lib/types';
import * as v from '../lib/views';
import { ciRange } from '../lib/panels';

const fmtPct = (x: number, d = 1) => `${x.toFixed(d)}%`;
const times = (x: number, d = 2) => `${x.toFixed(d)}×`;
const usd = (x: number) => `$${Math.round(x).toLocaleString('en-GB')}`;
/** "95% CI 1.25–1.45" */
const ci = (c: [number, number], d = 2) => `95% CI ${c[0].toFixed(d)}–${c[1].toFixed(d)}`;
const yearsOf = (rows: { year: number }[]) => rows.map((r) => String(r.year));

function List({ title, items }: { title: string; items: Item[] }) {
  return (
    <section className="rounded-xl border border-line bg-surface p-4">
      <h3 className="mb-3 text-sm font-medium text-body">{title}</h3>
      <ol className="space-y-3">
        {items.map((it, i) => (
          <li key={it.title} className="flex gap-3 text-[13px] leading-relaxed">
            <span className="font-mono text-accent">{i + 1}</span>
            <span><strong className="font-medium text-body">{it.title}</strong> <span className="text-muted">{it.text}</span></span>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** The first recommendation with the size of the problem, then the next three; the data has no costs to value them with. */
function Plan({ data }: { data: DashboardData }) {
  const [waits, burnout, flow, fast, ...rest] = data.recommendations_short;
  const f = facts(data);
  const { corr } = data.workforce;
  const gap = data.shock.intervals.ed_gap_post_pre;
  const recovered = [...new Set(data.electives.nordic_de_h2_2022.map((x) => x.country))];
  return (
    <Decision
      first={{
        ...waits, value: times(f.uk2024.uk_vs_2019), unit: `the UK's elective wait in 2024 against its own 2019 wait; the EU's is ${times(f.uk2024.eu_vs_2019)}, so the UK waits ${times(f.uk2024.uk_to_eu)} as long (${ci(data.electives.uk_to_eu_2024_ci)})`,
        href: '#electives', link: 'See the evidence',
      }}
      heading="Next for the board"
      next={[
        { ...burnout, value: `r = ${corr.within_countries.toFixed(2)}`, unit: `between burnout and vacancies within countries (${ci(corr.within_countries_ci)})`, href: '#workforce', link: 'See the link' },
        { ...flow, value: `${Math.abs(gap.value).toFixed(1)} points`, unit: `fewer emergency patients seen within 4 hours than before the pandemic (95% CI ${Math.abs(gap.ci[1]).toFixed(1)}–${Math.abs(gap.ci[0]).toFixed(1)})`, href: '#shock', link: 'See the shock' },
        { ...fast, value: `${Math.round((f.h2Min - 1) * 100)}% to ${Math.round((f.h2Max - 1) * 100)}%`, unit: `above their 2019 waits by late 2022: ${listOf(recovered)}`, href: '#electives', link: 'See who recovered' },
      ]}
    >
      Also for the board: {rest.map((x, i) => <span key={x.title}>{i > 0 && ' '}<strong className="font-medium text-body">{x.title}</strong> {x.text}</span>)}
    </Decision>
  );
}

export function SummaryTab({ data }: { data: DashboardData }) {
  const k = data.kpis;
  const q = data.shock.quarters;
  return (
    <div className="space-y-4">
      <Plan data={data} />
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Kpi label="Elective wait, 2021 ÷ 2019" value={times(k.elective_ratio)} caption="all regions, calendar-year averages" tone="bad"
          spark={{ values: data.electives.by_year.map((x) => x.wait), labels: yearsOf(data.electives.by_year), unit: ' weeks' }} />
        <Kpi label="ED seen within 4 hours" value={fmtPct(k.ed_post)} caption={`after the pandemic, from ${fmtPct(k.ed_pre)} before; lowest in Recovery, ${fmtPct(k.ed_recovery)}`} tone="bad"
          spark={{ values: q.map((x) => x.ed), labels: q.map((x) => x.quarter), unit: '%' }} />
        <Kpi label="UK spending per person" value={times(k.spend_ratio)} caption={`the EU's, 2018–2024 (${ci(data.spending.uk_to_eu_ci)})`} tone="warn"
          spark={{ values: data.spending.by_year.map((x) => x.uk_to_eu), labels: yearsOf(data.spending.by_year), unit: '×', digits: 2 }} />
        <Kpi label="UK staff vacancy rate" value={times(k.vacancy_ratio)} caption={`the EU's, all survey years (${ci(data.workforce.uk_eu_vacancy.ratio_ci)})`} tone="bad"
          spark={{ values: data.workforce.uk_eu_vacancy.by_year.map((x) => x.uk_to_eu), labels: yearsOf(data.workforce.uk_eu_vacancy.by_year), unit: '×', digits: 2 }} />
      </div>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <ChartCard
          title="Intensive care emptied again after the pandemic; emergency departments have not recovered"
          why="Intensive care filled up in the acute phase and emptied again; emergency departments fell furthest later, in Recovery, and are still below where they were."
          how="Mean of all region-quarters. Shaded: Acute Pandemic (2020 Q2–2021 Q3) and Recovery (2021 Q4–2022 Q4)."
          view={v.shockTrend(data)} height={360}
        />
        <List title="Top findings" items={data.short} />
      </div>
      <details className="rounded-xl border border-line bg-surface p-4">
        <summary className="cursor-pointer text-sm font-medium text-body">Findings and recommendations in full</summary>
        <div className="mt-3 grid gap-4 xl:grid-cols-2">
          <List title="Top findings in full" items={data.findings} />
          <List title="Recommendations in full" items={data.recommendations} />
        </div>
      </details>
    </div>
  );
}

export function ShockTab({ data }: { data: DashboardData }) {
  const f = facts(data);
  const slow = data.shock.slow_by_year;
  return (
    <div className="space-y-4">
      <div className="grid gap-4 xl:grid-cols-2">
        <ChartCard
          title={`Excess deaths are still above the expected level in ${data.shock.excess_still_above} of ${data.meta.countries} countries`}
          why={`${listOf(f.excessBelow)} is the only country below it. Highest in ${f.excessHighest.country} (${f.excessHighest.post.toFixed(1)}); the United Kingdom is ${f.excessUkRank === 5 ? 'fifth' : `number ${f.excessUkRank}`} (${f.excessUk.toFixed(1)}).`}
          how="Post-Pandemic (2023 Q1–2024 Q4) mean of the country's region-quarters, per 100,000 a quarter. The table has every phase."
          view={v.excessByCountry(data)} height={720} className="xl:row-span-2"
        />
        <ChartCard
          title="ICU and respiratory illness are back to normal; emergency 4-hour performance is not"
          why={`ICU occupancy rose ${(f.acute.icu_occupancy_pct - f.pre.icu_occupancy_pct).toFixed(1)} points in the acute phase and was back at ${fmtPct(f.post.icu_occupancy_pct)} after. Emergency departments went the other way: ${fmtPct(f.recovery.ed_4hr_pct)} seen within four hours in Recovery, ${fmtPct(f.post.ed_4hr_pct)} after, against ${fmtPct(f.pre.ed_4hr_pct)} before.`}
          how="Mean of all region-quarters in each phase (dim_date pandemic_phase)."
          view={v.byPhase(data)}
        />
        <ChartCard
          title={`Excess deaths peaked in ${data.shock.excess_peak.quarter} and are still above zero`}
          why={`Excess deaths peaked at ${data.shock.excess_peak.excess.toFixed(1)} per 100,000 in ${data.shock.excess_peak.quarter} and stayed high through Recovery. After the pandemic they average ${f.post.excess_mortality_per_100k.toFixed(1)}, falling to ${f.excessLast.excess.toFixed(1)} by ${f.excessLast.quarter}, but not yet back to zero: the shock lasted longer here than in intensive care.`}
          how="Deaths in the quarter above the 2015–2019 expected level, per 100,000; can be negative. Mean of all region-quarters. Blue: Post-Pandemic."
          view={v.excessTrend(data)}
        />
      </div>
      <MoreDetail count={5}>
        <div className="grid gap-4 xl:grid-cols-2">
          <ChartCard
            title="ICU occupancy rose in every country; some peaked later, in Recovery"
            why={`From ${f.icuSmallest.change.toFixed(1)} points (${f.icuSmallest.country}) to ${f.icuLargest.change.toFixed(1)} (${f.icuLargest.country}). In blue: ${listOf(f.recoveryPeak)} peaked later, in Recovery, a later wave rather than a smaller one.`}
            how="Acute Pandemic minus Pre-Pandemic ICU occupancy, mean of the country's region-quarters, in points. Blue: highest phase is Recovery."
            view={v.icuByCountry(data)} height={720} className="xl:row-span-2"
          />
          <ChartCard
            title="Respiratory illness rose in the acute phase and is back at its old level"
            why={`Up ${f.respiratoryRisePct.toFixed(0)}% in the acute phase (${fmtPct(f.pre.respiratory_illness_pct, 2)} to ${fmtPct(f.acute.respiratory_illness_pct, 2)} of the population a quarter) and back at ${fmtPct(f.post.respiratory_illness_pct, 2)} after the pandemic.`}
            how="Share of the population with a recorded respiratory illness that quarter; mean of all regions."
            view={v.respiratoryTrend(data)}
          />
          <ChartCard
            title="Every region's emergency departments fell furthest in Recovery"
            why={`All regions recovered part of the way after. The lowest quarter overall is ${f.edLowest.quarter} (${fmtPct(f.edLowest.ed)}).`}
            how="Mean of the region-quarters in each WHO region and phase. Eastern Mediterranean and South-East Asia are one country each."
            view={v.edByRegion(data)}
          />
          <ChartCard
            title="Readmissions and length of stay did not move in any phase"
            why={`Readmissions within 30 days stayed between ${fmtPct(Math.min(f.pre.readmission_30d_pct, f.acute.readmission_30d_pct, f.recovery.readmission_30d_pct, f.post.readmission_30d_pct), 2)} and ${fmtPct(Math.max(f.pre.readmission_30d_pct, f.acute.readmission_30d_pct, f.recovery.readmission_30d_pct, f.post.readmission_30d_pct), 2)}, and length of stay at about ${f.pre.avg_length_of_stay_days.toFixed(1)} days, in every phase: no pattern there.`}
            how="Mean of all region-quarters in each phase."
            view={v.flatMetrics(data)}
          />
          <ChartCard
            title="Beds fell a little every year; all-cause deaths rose and came back down"
            why={`Beds per 1,000 went from ${slow[0].beds.toFixed(2)} to ${slow[slow.length - 1].beds.toFixed(2)}, with no pandemic step. All-cause deaths per 1,000 rose to ${Math.max(...slow.map((x) => x.mortality)).toFixed(2)} and were ${slow[slow.length - 1].mortality.toFixed(2)} in ${slow[slow.length - 1].year}, the same shape as excess deaths.`}
            how="Mean of all region-quarters in each calendar year. Deaths per 1,000 is a crude rate: part of a country's level is the age of its population."
            view={v.slowMeasures(data)}
          />
        </div>
      </MoreDetail>
    </div>
  );
}

export function ElectivesTab({ data }: { data: DashboardData }) {
  const e = data.electives;
  const f = facts(data);
  const vac = e.drivers.find((x) => x.measure.startsWith('Vacancy'))!;
  const spd = e.drivers.find((x) => x.measure.startsWith('Health spending'))!;
  const china = e.drivers_scatter.find((x) => x.country === 'China')!;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Kpi label="Wait, 2021 ÷ 2019" value={times(e.ratio_2021_2019)} caption={`${e.by_year[1].wait.toFixed(1)} → ${e.by_year[3].wait.toFixed(1)} weeks, all regions`} tone="bad"
          spark={{ values: e.by_year.map((x) => x.wait), labels: yearsOf(e.by_year), unit: ' weeks' }} />
        <Kpi label="Rose at least 1.5 times" value={`${e.at_least_1_5} of ${e.countries}`} caption={`countries; ${e.similar_count} within ${e.similar_band} of ${times(e.ratio_2021_2019)}`} tone="bad" />
        <Kpi label="Nordic countries and Germany" value={`${times(f.h2Min)}–${times(f.h2Max)}`} caption="their 2019 wait, second half of 2022" tone="good" />
        <Kpi label="UK against its 2019 wait" value={times(f.uk2024.uk_vs_2019)} caption={`in 2024 (${f.uk2019.uk.toFixed(1)} → ${f.uk2024.uk.toFixed(1)} weeks)`} tone="bad"
          spark={{ values: e.uk_eu_by_year.map((x) => x.uk_vs_2019), labels: yearsOf(e.uk_eu_by_year), unit: '×', digits: 2 }} />
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <ChartCard
          title={`Waits rose at least 1.5 times in ${e.at_least_1_5} of ${e.countries} countries`}
          why={`Only the five Western Pacific countries (grey, ${times(e.western_pacific_range[0])}–${times(e.western_pacific_range[1])}) rose less; ${f.highest.country} most (${times(f.highest.ratio)}).`}
          how={`Country's 2021 mean ÷ its 2019 mean. Blue: at least 1.5 times. Dashed: all regions, ${times(e.ratio_2021_2019)}.`}
          view={v.electiveRatios(data)} height={720} className="xl:row-span-2"
        />
        <ChartCard
          title="Elective waits nearly doubled by 2021 and have not come back"
          why={`Waits were ${e.by_year[1].wait.toFixed(1)} weeks in 2019, peaked in 2021 at ${e.by_year[3].wait.toFixed(1)} and were ${e.by_year[e.by_year.length - 1].wait.toFixed(1)} in ${e.by_year[e.by_year.length - 1].year}, still above where they started.`}
          how="Median elective wait in weeks; mean of all region-quarters in each calendar year."
          view={v.waitsByYear(data)}
        />
        <ChartCard
          title={`Tax-funded systems ended 2024 anywhere from ${times(f.beveridgeFastest.vs_2019)} to ${times(f.beveridgeUk)} their 2019 wait`}
          why={`${f.beveridgeFastest.country} is the lowest of the twelve, the United Kingdom the highest. Whatever slowed the United Kingdom, it was not the model it shares with the Nordic countries.`}
          how="2024 mean wait ÷ the country's 2019 mean, Beveridge countries only."
          view={v.beveridgeRecovery(data)}
        />
        <ChartCard
          title="UK waits kept rising after the EU's fell"
          why={`The United Kingdom waited less than the EU in 2019 (${times(f.uk2019.uk_to_eu)}) and in 2021 (${times(f.uk2021.uk_to_eu)}). Its waits kept rising after the EU's fell: ${times(f.uk2023.uk_vs_2019)} its 2019 level in 2023, ${times(f.uk2024.uk_to_eu)} the EU's in 2024.`}
          how="United Kingdom region-quarters against the 10 EU members' region-quarters (is_eu_member TRUE), never against non-members."
          view={v.ukEuWaits(data)} className="xl:col-span-2"
        />
      </div>
      <MoreDetail count={4}>
        <div className="grid gap-4 xl:grid-cols-2">
          <ChartCard
            title="The Nordic countries and Germany were back near their 2019 waits by late 2022"
            why={`All five were back within ${Math.round((f.h2Min - 1) * 100)}% to ${Math.round((f.h2Max - 1) * 100)}% of their 2019 waits by the second half of 2022, about 18 months after the 2021 peak.`}
            how="Quarter's mean wait ÷ the country's 2019 mean, 2021 Q1 to 2024 Q4."
            view={v.nordicRecovery(data)}
          />
          <ChartCard
            title="The health system model does not explain who recovered"
            why="No pattern by model: the range inside each model is wider than the gap between them, and by 2024 the medians are within 0.1 of each other. National health insurance looks lowest only because three of its six countries are in the Western Pacific."
            how="Median of the country ratios in each dim_country healthcare_model (number of countries in brackets); the table has the lowest and highest 2021 rise. Too few countries per model to test the model as a cause."
            view={v.electivesByModel(data)}
          />
          <ChartCard
            title="Vacancies and spending do not explain who recovered"
            why={`Across the 32 countries the 2024 wait against 2019 lines up with the vacancy rate at r = ${vac.all.toFixed(2)}, but without the United Kingdom only ${vac.all_no_uk.toFixed(2)} (95% interval ${ciRange(vac.all_no_uk_ci)}); spending per person ${spd.all_no_uk < 0 ? '−' : ''}${Math.abs(spd.all_no_uk).toFixed(2)} (${ciRange(spd.all_no_uk_ci)}). Every interval without the United Kingdom crosses zero: no clear link, though a moderate one is not ruled out.`}
            how="Pearson correlation of each country's 2024 wait ÷ its 2019 wait with a country average. The table adds the rank correlation and the high-income countries."
            view={v.recoveryDrivers(data)}
          />
          <ChartCard
            title="The United Kingdom alone makes the link between vacancies and recovery"
            why={`The United Kingdom has the highest vacancy rate and the slowest recovery, so it alone makes the link. China has the same vacancy rate and was back to ${times(china.recovery)} its 2019 wait.`}
            how="One dot per country: mean vacancy rate in the 2022–2024 surveys against the 2024 wait ÷ the 2019 wait."
            view={v.vacancyRecovery(data)}
          />
        </div>
      </MoreDetail>
    </div>
  );
}

export function SpendingTab({ data }: { data: DashboardData }) {
  const s = data.spending;
  const f = facts(data);
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Kpi label="UK spending per person" value={usd(s.uk)} caption="2018–2024 average, USD" tone="warn"
          spark={{ values: s.by_year.map((x) => x.uk), labels: yearsOf(s.by_year), unit: ' USD', digits: 0 }} />
        <Kpi label="EU members" value={usd(s.eu)} caption="2018–2024 average, USD" />
        <Kpi label="UK ÷ EU" value={times(s.uk_to_eu)} caption={`${ci(s.uk_to_eu_ci)}; between ${f.spendRatioMin.toFixed(2)} and ${f.spendRatioMax.toFixed(2)} in every year`} tone="warn"
          spark={{ values: s.by_year.map((x) => x.uk_to_eu), labels: yearsOf(s.by_year), unit: '×', digits: 2 }} />
        <Kpi label="Growth a year" value={`${s.growth_pct_a_year.uk.toFixed(1)}%`} caption={`United Kingdom; EU ${s.growth_pct_a_year.eu.toFixed(1)}%, 2018 to 2024`} />
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <ChartCard
          title={`The United Kingdom spends ${Math.round((1 - s.uk_to_eu) * 100)}% less per person than the EU, and the gap does not close`}
          why={`Both grow at the same pace from 2018 to 2024, so neither catches up.`}
          how="Health spending per person in USD; mean of the region-quarters in each year."
          view={v.spendByYear(data)}
        />
        <ChartCard
          title={`Only ${listOf(f.cheapestEu)} spend less per person than the United Kingdom`}
          why={`EU members range from ${usd(f.euRange[0])} to ${usd(f.euRange[1])}. The United Kingdom spends ${usd(s.uk)}.`}
          how="Mean of each country's region-quarters, 2018–2024. Dashed line: the United Kingdom."
          view={v.spendEuCountries(data)}
        />
      </div>
    </div>
  );
}

export function WorkforceTab({ data }: { data: DashboardData }) {
  const w = data.workforce;
  const f = facts(data);
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Kpi label="Burnout peak" value={w.burnout_peak.burnout.toFixed(1)} caption={`in ${w.burnout_peak.year}, from ${f.burnoutFirst.toFixed(1)} in ${f.firstYear}; index 0–100`} tone="warn"
          spark={{ values: w.by_year.map((x) => x.burnout_index), labels: yearsOf(w.by_year) }} />
        <Kpi label="Burnout and vacancies" value={`r = ${w.corr.pooled.toFixed(2)}`} caption={`${ci(w.corr.pooled_ci)}, ${w.corr.points.toLocaleString('en-GB')} region-years; ${w.corr.within_countries.toFixed(2)} within countries (${ci(w.corr.within_countries_ci)})`} />
        <Kpi label="UK vacancy rate" value={fmtPct(w.uk_eu_vacancy.uk)} caption={`${times(w.uk_eu_vacancy.ratio)} the EU's ${fmtPct(w.uk_eu_vacancy.eu)} (${ci(w.uk_eu_vacancy.ratio_ci)})`} tone="bad"
          spark={{ values: w.uk_eu_vacancy.by_year.map((x) => x.uk), labels: yearsOf(w.uk_eu_vacancy.by_year), unit: '%' }} />
        <Kpi label="Burnout fall, 2022 to 2024" value={`${Math.abs(w.burnout_change_2022_2024.uk).toFixed(1)} pts`} caption={`United Kingdom; ${Math.abs(w.burnout_change_2022_2024.other_high_income).toFixed(1)} for other high-income countries`} tone="warn" />
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <ChartCard
          title={`Burnout and vacancies both peaked in ${w.burnout_peak.year}`}
          why={`Burnout rose every year to ${w.burnout_peak.year}, then fell to ${f.burnoutLast.toFixed(1)} by ${f.lastYear}. Vacancies peaked the same year (${fmtPct(f.vacancyPeak.vacancy_rate_pct)}). Doctors per 1,000 rose from ${f.doctors[0].toFixed(2)} to ${f.doctors[1].toFixed(2)} and nurses from ${f.nurses[0].toFixed(2)} to ${f.nurses[1].toFixed(2)}.`}
          how="Annual staff survey; mean of all regions in each survey year. The table adds staffing and the share trained abroad."
          view={v.burnoutVacancyByYear(data)}
        />
        <ChartCard
          title="More burnout goes with more vacancies"
          why={`Correlation r = ${w.corr.pooled.toFixed(2)}, r² ${w.corr.r_squared.toFixed(2)}: about ${w.corr.vacancy_per_burnout_point.toFixed(2)} vacancy points for each burnout point.`}
          how="Each dot is one region in one survey year. Dashed: least-squares line. A correlation, not a cause."
          view={v.burnoutScatter(data)} height={320}
        />
        <ChartCard
          title="The link is inside countries, not between them"
          why={`Inside a country, vacancies rise and fall with burnout (r = ${w.corr.within_countries.toFixed(2)}). Between countries there is almost no link (r = ${w.corr.between_countries.toFixed(2)}): a country's burnout level says little about its vacancy level.`}
          how="Pearson r. Within countries: each country's own mean removed from both measures. Between: the 32 country averages."
          view={v.correlationLevels(data)}
        />
        <ChartCard
          title={`The UK's vacancy rate is ${times(w.uk_eu_vacancy.ratio)} the EU's, and the gap widened`}
          why={`Year by year, the United Kingdom's rate went from ${times(f.vacancyRatioFirst)} the EU's in ${f.firstYear} to ${times(f.vacancyRatioLast)} in ${f.lastYear}.`}
          how="United Kingdom region-years against the 10 EU members' region-years."
          view={v.ukEuVacancy(data)}
        />
        <ChartCard
          title="UK burnout is falling half as fast as in other high-income countries"
          why={`From the 2022 peak, United Kingdom burnout fell ${(f.burnUk2022 - f.burnUk2024).toFixed(1)} points (${f.burnUk2022.toFixed(1)} to ${f.burnUk2024.toFixed(1)}); the other high-income countries fell ${(f.burnHi2022 - f.burnHi2024).toFixed(1)} (${f.burnHi2022.toFixed(1)} to ${f.burnHi2024.toFixed(1)}).`}
          how="Other high-income countries: income group High income without the United Kingdom (18 countries)."
          view={v.ukBurnout(data)} className="xl:col-span-2"
        />
      </div>
    </div>
  );
}

export function DiseaseTab({ data }: { data: DashboardData }) {
  const f = facts(data);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 xl:grid-cols-2">
        <ChartCard
          title="Recorded cardiovascular disease rises in every region, with no pandemic dip"
          why={`Up ${f.cvdSlopeMin.toFixed(2)} to ${f.cvdSlopeMax.toFixed(2)} points a year. A crude all-age rate, so part of the rise can be populations getting older.`}
          how="Share of the population with recorded cardiovascular disease; mean of the region-quarters in each year. Crude, not age-standardised."
          view={v.cvdTrend(data)}
        />
        <ChartCard
          title="Age-adjusted diabetes rises in every region"
          why={`Up ${f.diaSlopeMin.toFixed(2)} to ${f.diaSlopeMax.toFixed(2)} points a year in every region. This rate is age-adjusted, so the rise is not populations getting older: more adults of the same age have diabetes.`}
          how="Share of adults aged 20 to 79 with diabetes, age-adjusted (comparative prevalence); mean of the region-quarters in each year."
          view={v.diabetesTrend(data)}
        />
        <ChartCard
          title="No region is rising much faster than the others"
          why="The slopes sit close together for both conditions. South-East Asia (India alone) is highest for cardiovascular disease."
          how="Least-squares slope of the yearly averages, 2018–2024, in percentage points a year. The table under each trend chart has the endpoint estimate ((2024 − 2018) ÷ 6)."
          view={v.diseaseSlopes(data)}
        />
        <ChartCard
          title="Recorded cancer falls in low-income countries, likely a recording effect"
          why={`High-income countries: ${f.cancerHigh.y2018.toFixed(1)} to ${f.cancerHigh.y2024.toFixed(1)} per 100,000 (${f.cancerHigh.slope > 0 ? '+' : ''}${f.cancerHigh.slope.toFixed(1)} a year). Low-income countries: ${f.cancerLow.y2018.toFixed(1)} to ${f.cancerLow.y2024.toFixed(1)} (${f.cancerLow.slope.toFixed(1)} a year), falling every year, more likely thin diagnosis and registration than fewer cancers.`}
          how="Recorded cases per 100,000, indexed to 2018 = 100 so both groups share one axis; the table has the rates. Crude, not age-standardised."
          view={v.cancerIndex(data)}
        />
      </div>
    </div>
  );
}

export function MethodTab({ data }: { data: DashboardData }) {
  const f = facts(data);
  return (
    <div className="space-y-4">
      <ChartCard
        title="Countries with more regions weigh more in every average"
        why={`Every number is a mean of regions, not people. ${listOf(f.regionsMaxCountries)} have ${f.regionsMax} regions each, so they weigh three times as much as a four-region country in a pooled average, as in the brief's AVERAGE measures.`}
        how={`${data.meta.regions} regions in ${data.meta.countries} countries; each region has one row a quarter (28 quarters) and one survey row a year (7 years). Blue: ${f.regionsMax} regions.`}
        view={v.regionsPerCountry(data)} height={640}
      />
      <section className="rounded-xl border border-line bg-surface p-4" aria-labelledby="weighting">
        <h3 id="weighting" className="mb-1 text-sm font-medium text-body">Weighting check</h3>
        <p className="mb-3 text-xs text-muted">
          The brief averages over regions, so a country weighs as much as its number of regions. Counted once per country, the headline numbers barely move; weighted by population, China and India pull the pandemic measures down a little. The pattern is the same.
        </p>
        <DataTable
          caption="Headline numbers three ways"
          columns={['Measure', ...data.by_country.weighting.columns]}
          rows={data.by_country.weighting.rows.map((r) => [r.measure, ...r.values.map((x) => (r.measure.startsWith('Elective') ? x : Math.round(x * 10) / 10))])}
        />
      </section>
      <div className="grid gap-4 xl:grid-cols-2">
        <List title="How the numbers are measured" items={data.method} />
        <List title="What the data cannot show" items={data.caveats} />
      </div>
    </div>
  );
}

export function CountriesTab({ data, country }: { data: DashboardData; country: string }) {
  const list = data.by_country.countries;
  const c = list.find((x) => x.country === country) ?? list.find((x) => x.country === 'United Kingdom')!;
  const all = data.by_country.all.summary;
  const s = c.summary;
  const choose = (name: string) => {
    window.location.hash = `countries/${encodeURIComponent(name)}`;
  };
  // A country is above or below all regions only when their average lies outside its own 95% interval.
  type Key = keyof typeof c.ci;
  const versus = (k: Key) => (all[k] < c.ci[k][0] ? 'above' : all[k] > c.ci[k][1] ? 'below' : 'not clearly different from');
  const toneOf = (k: Key, above: 'warn' | 'bad' | 'good', below: 'warn' | 'bad' | 'good') => ({ above, below, 'not clearly different from': 'neutral' } as const)[versus(k)];
  const diff = (x: number, y: number, d = 1, unit = '') => `${x >= y ? '+' : '−'}${Math.abs(x - y).toFixed(d)}${unit}`;
  const rows = [...list].sort((a, b) => a.country.localeCompare(b.country));
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-xs text-muted">
          Country
          <select
            value={c.country} onChange={(e) => choose(e.target.value)}
            className="rounded border border-line bg-surface px-2 py-1.5 text-sm text-body"
          >
            {rows.map((x) => <option key={x.country} value={x.country}>{x.country}</option>)}
          </select>
        </label>
        <p className="pb-1.5 text-xs text-muted">
          {c.who_region} · {c.income_group} · {c.model} model · {c.eu ? 'EU member' : 'not an EU member'} · {c.regions} health system regions
        </p>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Kpi label="ICU rise, acute phase" value={`+${s.icu_change.toFixed(1)} pts`} caption={`95% CI ${ciRange(c.ci.icu_change, 1)}; all regions +${all.icu_change.toFixed(1)}`} tone={toneOf('icu_change', 'warn', 'good')} />
        <Kpi label="ED within 4 hours, Recovery" value={fmtPct(s.ed_recovery)} caption={`95% CI ${ciRange(c.ci.ed_recovery, 1)}%; all regions ${fmtPct(all.ed_recovery)}`} tone={toneOf('ed_recovery', 'good', 'bad')} />
        <Kpi label="Excess deaths after" value={s.excess_post.toFixed(1)} caption={`per 100,000 a quarter; 95% CI ${ciRange(c.ci.excess_post, 1)}; all regions ${all.excess_post.toFixed(1)}`} tone={toneOf('excess_post', 'bad', 'good')}
          spark={{ values: c.excess_quarters, labels: data.by_country.quarters }} />
        <Kpi label="Elective wait, 2024 ÷ 2019" value={times(s.wait_2024_2019)} caption={`95% CI ${ciRange(c.ci.wait_2024_2019)}; all regions ${times(all.wait_2024_2019)}`} tone={toneOf('wait_2024_2019', 'bad', 'good')}
          spark={{ values: c.years.map((x) => x.wait), labels: yearsOf(c.years), unit: ' weeks' }} />
        <Kpi label="Spending per person" value={usd(s.spend)} caption={`2018–2024; 95% CI ${usd(c.ci.spend[0])} to ${usd(c.ci.spend[1])}; all regions ${usd(all.spend)}`}
          spark={{ values: c.years.map((x) => x.spend), labels: yearsOf(c.years), unit: ' USD', digits: 0 }} />
        <Kpi label="Vacancy rate" value={fmtPct(s.vacancy)} caption={`all survey years; 95% CI ${ciRange(c.ci.vacancy, 1)}%; all regions ${fmtPct(all.vacancy)}`} tone={toneOf('vacancy', 'warn', 'good')}
          spark={{ values: c.years.map((x) => x.vacancy), labels: yearsOf(c.years), unit: '%' }} />
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <ChartCard
          title={`${c.country}: ED 4-hour performance ${diff(s.ed_post_gap, 0)} points after the pandemic`}
          why={`Against its own Pre-Pandemic level; all regions ${diff(all.ed_post_gap, 0)}. ICU occupancy rose ${s.icu_change.toFixed(1)} points in the acute phase (all regions ${all.icu_change.toFixed(1)}).`}
          how="Mean of the country's region-quarters in each phase. Dashed: all regions."
          view={v.countryPhases(data, c)}
        />
        <ChartCard
          title={`${c.country}: ${s.excess_post.toFixed(1)} excess deaths per 100,000 a quarter after the pandemic`}
          why={`${diff(s.excess_post, all.excess_post)} against all regions, which average ${all.excess_post.toFixed(1)}.`}
          how="Deaths above the 2015–2019 expected level, per 100,000; can be negative. Dashed: all regions."
          view={v.countryExcess(data, c)}
        />
        <ChartCard
          className="xl:col-span-2"
          title={`${c.country}: waits ${times(s.wait_2024_2019)} their 2019 level in 2024`}
          why={`In 2021 it was ${times(s.wait_2021_2019)}. All regions: ${times(all.wait_2021_2019)} in 2021 and ${times(all.wait_2024_2019)} in 2024.`}
          how="Median elective wait in weeks; mean of the region-quarters in each year."
          view={v.countryWaits(data, c)}
        />
        <ChartCard
          title={`${c.country}: vacancies ${versus('vacancy')} all regions`}
          why={`Vacancies average ${fmtPct(s.vacancy)} over the survey years (95% CI ${ciRange(c.ci.vacancy, 1)}%), against ${fmtPct(all.vacancy)} for all regions.`}
          how="Funded clinical posts vacant at the survey date; mean of the country's regions in each survey year."
          view={v.countryVacancy(data, c)}
        />
        <ChartCard
          title={`${c.country}: burnout ${versus('burnout_2024')} all regions in 2024`}
          why={`Burnout was ${s.burnout_2024.toFixed(1)} (95% CI ${ciRange(c.ci.burnout_2024, 1)}), against ${all.burnout_2024.toFixed(1)} for all regions.`}
          how="Burnout index, 0 (none) to 100 (severe), annual staff survey; mean of the country's regions in each year."
          view={v.countryBurnout(data, c)}
        />
      </div>
      <section className="rounded-xl border border-line bg-surface p-4" aria-labelledby="all-countries">
        <h3 id="all-countries" className="mb-1 text-sm font-medium text-body">All countries</h3>
        <p className="mb-3 text-xs text-muted">The same numbers for every country, to see how widely they vary. Select a country to see its charts.</p>
        <DataTable
          caption="Key measures for every country" names={list.map((x) => x.country)}
          columns={['Country', 'Model', 'ICU rise (pts)', 'ED in Recovery %', 'Excess deaths after', 'Wait 2021 ÷ 2019', 'Wait 2024 ÷ 2019', 'Spend per person ($)', 'Vacancy %', 'Burnout 2024']}
          rows={[
            ...rows.map((x) => [x.country, x.model, x.summary.icu_change, x.summary.ed_recovery, x.summary.excess_post, x.summary.wait_2021_2019, x.summary.wait_2024_2019, x.summary.spend, x.summary.vacancy, x.summary.burnout_2024]),
            ['All regions', '', all.icu_change, all.ed_recovery, all.excess_post, all.wait_2021_2019, all.wait_2024_2019, all.spend, all.vacancy, all.burnout_2024],
          ]}
        />
      </section>
    </div>
  );
}
