import { ChartCard, Kpi } from '../components/Card';
import { Decision } from '../components/Decision';
import { MoreDetail } from '../components/MoreDetail';
import { facts, words } from '../lib/facts';
import { ciRange } from '../lib/panels';
import type { DashboardData, Item } from '../lib/types';
import * as v from '../lib/views';

const fmtPct = (x: number, d = 1) => `${x.toFixed(d)}%`;
const signed = (x: number) => `${x < 0 ? '−' : '+'}${Math.abs(x).toFixed(1)}`;
/** "95% CI −21.2 to −10.7" */
const num = (x: number) => `${x < 0 ? '−' : ''}${Math.abs(x).toFixed(1)}`;
const ci = (c: [number, number]) => `95% CI ${num(c[0])} to ${num(c[1])}`;
const storeMonths = (data: DashboardData) => data.reset.monthly.filter((x) => x.group === 'Stores');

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

/** The first priority with its effect in people, then the three a number can stand next to; the data has no costs. */
function Plan({ data }: { data: DashboardData }) {
  const [reset, career, referrals, young, ...rest] = data.recommendations_short;
  const f = facts(data);
  const { value } = data.reset;
  return (
    <Decision
      first={{
        ...reset, value: `About ${value.avoided_per_year}`, unit: `fewer store resignations a year than if stores had followed the sites without the reset (95% CI ${value.avoided_ci[0]} to ${value.avoided_ci[1]})`,
        href: '#reset', link: 'See the evidence',
      }}
      heading="Next in the 2027 people plan"
      next={[
        { ...career, value: fmtPct(f.careerShareAfter, 0), unit: `of store resignations are for career progression, ${fmtPct(f.careerShareBefore, 0)} before the reset`, href: '#reset', link: 'See the reasons' },
        { ...referrals, value: fmtPct(f.referral.rate_pct), unit: `of referrals resign in their first year (95% CI ${ciRange(f.referral.ci, 1)}%), against ${fmtPct(f.jobBoard.rate_pct)} of job-board hires (${ciRange(f.jobBoard.ci, 1)}%)`, href: '#losing', link: 'See the channels' },
        { ...young, value: fmtPct(f.cmp1824.post), unit: `a year is the voluntary turnover of 18–24-year-olds at the sites without the reset, against ${fmtPct(f.store1824.post)} in stores`, href: '#losing', link: 'See the ages' },
      ]}
    >
      Also in the plan: {rest.map((x, i) => <span key={x.title}>{i > 0 && ' '}<strong className="font-medium text-body">{x.title}</strong> {x.text}</span>)}
    </Decision>
  );
}

export function SummaryTab({ data }: { data: DashboardData }) {
  const k = data.kpis;
  const stores = storeMonths(data);
  return (
    <div className="space-y-4">
      <Plan data={data} />
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Kpi label="Store turnover, after the reset" value={fmtPct(k.store_post_pct)} caption={`from ${fmtPct(k.store_pre_pct)} before; voluntary, annualised`} tone="good"
          spark={{ values: stores.map((x) => x.rolling3_pct), labels: stores.map((x) => x.month), unit: '%' }} />
        <Kpi label="Beyond the comparison sites" value={`${signed(k.did_pp)} pts`} caption={`${ci(data.reset.did_ci)}; they moved ${fmtPct(k.comparison_pre_pct)} → ${fmtPct(k.comparison_post_pct)}`} tone="good" />
        <Kpi label="Resign in their first year" value={fmtPct(k.first_year_share_pct)} caption="of voluntary leavers, Jan 2024 – Sep 2026" tone="warn" />
        <Kpi label="Sickness absence rate" value={fmtPct(k.absence_rate_pct, 2)} caption={`days lost ÷ days available; ${fmtPct(facts(data).dcNight, 2)} on distribution centre nights`}
          spark={{ values: data.absence.by_year_quarter.map((x) => x.rate_pct), labels: data.absence.by_year_quarter.map((x) => `${x.year} Q${x.quarter}`), unit: '%', digits: 2 }} />
      </div>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <ChartCard
          title="Store turnover fell after the reset; the sites without it stayed where they were"
          why="The Store Rota and Pay Reset ran from April to June 2025. The distribution centres and the contact centre did not take part."
          how="Voluntary leaving rows ÷ month-end headcount rows × 12, rolling three months. Comparison sites: distribution centres and the contact centre."
          view={v.turnoverTrend(data)} height={360}
        />
        <List title="Top findings" items={data.short} />
      </div>
      <details className="rounded-xl border border-line bg-surface p-4">
        <summary className="cursor-pointer text-sm font-medium text-body">Findings and recommendations in full</summary>
        <div className="mt-3 grid gap-4 xl:grid-cols-2">
          <List title="Top findings in full" items={data.findings} />
          <List title="Priorities in full" items={data.recommendations} />
        </div>
      </details>
    </div>
  );
}

export function ResetTab({ data }: { data: DashboardData }) {
  const r = data.reset;
  const stores = storeMonths(data);
  const f = facts(data);
  return (
    <div className="space-y-4">
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      <Kpi label="Store resignations avoided a year" value={`about ${r.value.avoided_per_year}`} caption={`95% CI ${r.value.avoided_ci[0]} to ${r.value.avoided_ci[1]}; ${r.value.store_leavers_post_per_year} a year after the reset, against ${r.value.expected_leavers_per_year} on the comparison sites' trend`} tone="good" />
      <Kpi label="Beyond the comparison sites" value={`${signed(r.did_pp)} pts`} caption={`${ci(r.did_ci)}; stores ${fmtPct(data.kpis.store_pre_pct)} → ${fmtPct(data.kpis.store_post_pct)}, voluntary, annualised`} tone="good"
        spark={{ values: stores.map((x) => x.rolling3_pct), labels: stores.map((x) => x.month), unit: '%' }} />
      <Kpi label="Store requisitions a month" value={f.storeRequisitions.post.toFixed(1)} caption={`from ${f.storeRequisitions.pre.toFixed(1)} before (${signed(f.storeRequisitions.change_pct)}%)`} tone="good" />
      <Kpi label="Store first-year turnover" value={fmtPct(f.storeFirstYear.post)} caption={`from ${fmtPct(f.storeFirstYear.pre)}; comparison sites ${fmtPct(f.cmpFirstYear.pre)} → ${fmtPct(f.cmpFirstYear.post)}`} tone="good" />
    </div>
    <div className="grid gap-4 xl:grid-cols-2">
      <ChartCard
        title={`Stores fell ${Math.abs(r.did_pp).toFixed(1)} points more than the sites without the reset`}
        why={`Stores fell ${Math.abs(r.store_change_pp).toFixed(1)} points; the distribution centres and contact centre together fell ${Math.abs(r.comparison_change_pp).toFixed(1)}. The difference, ${Math.abs(r.did_pp).toFixed(1)} points (95% CI ${Math.abs(r.did_ci[1]).toFixed(1)} to ${Math.abs(r.did_ci[0]).toFixed(1)}, resampling sites), is the change the comparison sites do not explain.`}
        how="Annualised voluntary turnover. Pre-Reset Jan 2024 – Mar 2025, Post-Reset Jul 2025 – Sep 2026; the transition quarter is left out."
        view={v.resetBySiteType(data)}
      />
      <ChartCard
        title={`Turnover fell in ${f.storesFell} of ${f.storeCount} stores`}
        why={`The biggest falls were in stores that had the highest turnover before; the ${words(f.storesRose)} that rose are mostly small stores, where one or two leavers move the rate a lot.`}
        how="Post-Reset minus Pre-Reset, in points. Red: rose. Dashed line: the change at the comparison sites."
        view={v.storeChanges(data)} height={1270} className="xl:row-span-3"
      />
      <ChartCard
        title="Stores stopped losing people over pay and hours; career progression is now the top reason"
        why={`Pay fell from ${f.payPre.toFixed(1)} to ${f.payPost.toFixed(1)} leavers a year per 100 colleagues, hours and scheduling from ${f.hoursPre.toFixed(1)} to ${f.hoursPost.toFixed(1)}. Career progression is now the main reason (${fmtPct(f.careerShareAfter, 0)} of store resignations, ${fmtPct(f.careerShareBefore, 0)} before).`}
        how="Store voluntary leavers by recorded reason, per 100 colleagues a year (leavers ÷ month-end headcount rows × 12 × 100). The table adds the comparison sites."
        view={v.storeReasons(data)}
      />
      <ChartCard
        title="The stores with the highest turnover before fell most"
        why={`Turnover before and the change after correlate at ${f.preChangeCorr.toFixed(2)}. Part of that is regression to the mean; the stores that rose (red) are mostly small, where one or two leavers move the rate a lot.`}
        how="Each dot is a store, sized by its average headcount. Horizontal: Pre-Reset voluntary turnover. Vertical: Post-Reset minus Pre-Reset, in points; dashed line at no change."
        view={v.storePreVsChange(data)} height={340}
      />
    </div>
    <MoreDetail count={3}>
      <div className="grid gap-4 xl:grid-cols-2">
        <ChartCard
          title="Store eNPS turned positive after the reset; the contact centre stays lowest"
          why={`Store eNPS went from ${signed(f.enpsBefore)} to ${signed(f.enpsAfter)}, driven by the rota and pay statements.`}
          how="eNPS = % scoring 9–10 minus % scoring 0–6. HO: head office. Survey groups as recorded; every group has at least 10 responses a wave."
          view={v.enpsByWave(data)}
        />
        <ChartCard
          title="The rota and pay statements moved most; career moved least"
          why={`Rota went ${f.rotaBefore.toFixed(2)} → ${f.rotaAfter.toFixed(2)} and pay ${f.payBefore.toFixed(2)} → ${f.payAfter.toFixed(2)} out of 5; career only ${f.careerBefore.toFixed(2)} → ${f.careerAfter.toFixed(2)}, which matches career progression becoming the main reason to leave.`}
          how="Average score from 1 to 5 of store responses in each wave. The table adds the other sites. Anonymous answers, so they cannot be linked to who left."
          view={v.storeStatements(data)}
        />
        <ChartCard
          title="Stores with a higher eNPS lose fewer colleagues afterwards"
          why="Resignations in the six months after the survey; the link is clearer after the reset. An association across stores, not proof that eNPS drives turnover."
          how={`Horizontal: store eNPS in the wave. Vertical: the store's annualised voluntary turnover in the six months after the survey closed. Stores with at least 10 responses in the wave (${r.site_waves_under_10} site waves had fewer and are left out). June 2026 has only three months after it, so it is in the table of the findings, not here.`}
          view={v.enpsScatter(data)} height={320}
        />
      </div>
    </MoreDetail>
    <p className="text-xs text-muted">
      Resignations avoided: {Math.abs(r.did_pp).toFixed(1)} points × {Math.round(r.value.store_avg_headcount_post).toLocaleString('en-GB')} colleagues, the stores' average headcount after the reset. The data has no recruitment or training costs, so this is not turned into pounds.
    </p>
    </div>
  );
}

export function LosingTab({ data }: { data: DashboardData }) {
  const t = data.turnover;
  const f = facts(data);
  return (
    <div className="space-y-4">
    <div className="grid gap-4 xl:grid-cols-3">
      <ChartCard
        title={`${fmtPct(t.first_year_share_pct)} of resignations come in the first year`}
        why={`${fmtPct(t.first_year_share_pct)} of the ${t.voluntary_leavers.toLocaleString('en-GB')} voluntary leavers left within a year, ${f.underThreeMonths.toLocaleString('en-GB')} of them within three months.`}
        how="Days from hire_date to termination_date, voluntary leavers who left between January 2024 and September 2026. Blue: the first year."
        view={v.tenureAtExit(data)}
      />
      <ChartCard
        title="Referral hires resign in their first year at less than half the job-board rate"
        why="Agency hires resign about as often as job-board hires. The order is the same for store hires alone. The whiskers are 95% intervals; referrals' and the job board's do not overlap."
        how={`Hires ${t.first_year_cohort.from} to ${t.first_year_cohort.to} (${t.first_year_cohort.hires.toLocaleString('en-GB')}), so each has a full year in the data; resigned voluntarily within 365 days.`}
        view={v.firstYearBySource(data)}
      />
      <ChartCard
        title={`18–24-year-olds leave ${(f.age1824 / f.age2534).toFixed(1)} times as fast as 25–34-year-olds`}
        why={`${fmtPct(f.age1824)} a year, against ${fmtPct(f.age2534)}.`}
        how="Annualised voluntary turnover, January 2024 to September 2026, by the age band on each monthly row."
        view={v.byAgeBand(data)}
      />
    </div>
    <MoreDetail count={4}>
      <div className="grid gap-4 xl:grid-cols-3">
        <ChartCard
          title="The reset helped new store colleagues most"
          why={`Store first-year turnover fell from ${fmtPct(f.storeFirstYear.pre)} to ${fmtPct(f.storeFirstYear.post)}, against ${fmtPct(f.cmpFirstYear.pre)} to ${fmtPct(f.cmpFirstYear.post)} at the comparison sites. It is still the stage where most people leave.`}
          how="Annualised voluntary turnover, Pre-Reset against Post-Reset. First year: monthly rows with tenure_months under 12."
          view={v.earlyLeaversByPeriod(data)} className="xl:col-span-1"
        />
        <ChartCard
          title="18–24-year-olds now leave fastest outside stores"
          why={`In stores, 18–24-year-olds went from ${fmtPct(f.store1824.pre)} to ${fmtPct(f.store1824.post)}; at the comparison sites they stayed at ${fmtPct(f.cmp1824.post)}.`}
          how="Annualised voluntary turnover by the age band on each monthly row, Pre-Reset against Post-Reset."
          view={v.ageByPeriod(data)} className="xl:col-span-2"
        />
        <ChartCard
          title="Performance ratings barely predict who resigns"
          why={`Among rated colleagues, turnover only runs from ${fmtPct(f.ratedMin)} to ${fmtPct(f.ratedMax)} a year; "Not Yet Rated" (${fmtPct(f.notYetRated)}) is the first year again. In stores the reset cut Strong and Outstanding turnover from ${fmtPct(f.storeTop.pre.top_turnover_pct)} to ${fmtPct(f.storeTop.post.top_turnover_pct)}: about ${f.storeTop.pre.top_leavers_per_year} such leavers a year before, ${f.storeTop.post.top_leavers_per_year} after.`}
          how="Annualised voluntary turnover by performance_rating on the monthly row (for a leaver, their latest rating), Pre-Reset against Post-Reset. The table adds the whole window."
          view={v.ratingByPeriod(data)} className="xl:col-span-2"
        />
        <ChartCard
          title="Resignations fell; dismissals did not rise"
          why={`Store involuntary turnover went from ${fmtPct(f.storeInvoluntary.pre)} to ${fmtPct(f.storeInvoluntary.post)}. Counting every leaver, stores fell ${Math.abs(data.performance.involuntary.all_leaver_did_pp).toFixed(1)} points more than the comparison sites. Failed probation is rare (${fmtPct(data.performance.involuntary.failed_probation.pct)} of hires).`}
          how="Annualised turnover by leaver_type: Voluntary, and Involuntary (conduct, capability, failed probation, attendance). The table adds all leavers, including retirement and end of fixed term."
          view={v.leaverTypesByPeriod(data)}
        />
      </div>
    </MoreDetail>
    </div>
  );
}

export function RecruitmentTab({ data }: { data: DashboardData }) {
  const f = facts(data);
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <ChartCard
        title={`${f.slowestFamily.job_family} posts take longest to fill: ${f.slowestFamily.median_days} days`}
        why={`${f.fastestFamily.job_family} posts fill in a median ${f.fastestFamily.median_days} days; ${f.slowestFamily.job_family.toLowerCase()} posts take ${f.slowestFamily.median_days}, and ${f.slowestFamily.median_days_external} when hired externally.`}
        how="Median days_to_fill, requisitions Filled or Offer Accepted (the median, because time to fill is skewed)."
        view={v.timeToFill(data)}
      />
      <ChartCard
        title="Referred candidates accept the most offers"
        why={`Referred candidates accept ${fmtPct(f.referralAcceptance)} of offers; the other external channels ${fmtPct(f.otherAcceptanceMin)} to ${fmtPct(f.otherAcceptanceMax)}. Speed barely differs between channels (${f.fillDaysMin}–${f.fillDaysMax} days median).`}
        how="Offers accepted ÷ offers made, all requisitions. Internal moves are left out of the chart (the table keeps them)."
        view={v.offerAcceptance(data)}
      />
    </div>
  );
}

export function AbsenceTab({ data }: { data: DashboardData }) {
  const a = data.absence;
  const f = facts(data);
  return (
    <div className="grid gap-4 xl:grid-cols-3">
      <ChartCard
        title={`Distribution centre nights lose ${(f.dcNight / a.company_rate_pct).toFixed(1)} times the company absence rate`}
        why={`Distribution centre nights lose ${fmtPct(f.dcNight, 2)} of available days, ${(f.dcNight / a.company_rate_pct).toFixed(1)} times the company rate; head office loses ${fmtPct(f.headOffice, 2)}.`}
        how="Working days lost ÷ available working days, each table filtered by its own site and shift."
        view={v.absenceBySiteShift(data)}
      />
      <ChartCard
        title="Absence peaks in the first quarter every year"
        why="The first quarter is the highest in every year; the third is the lowest."
        how="Days lost by spell start date ÷ days available in the months of that quarter. 2026 ends in September."
        view={v.absenceByQuarter(data)}
      />
      <ChartCard
        title="Musculoskeletal and mental health are half of days lost"
        why={`Long-term spells (four weeks or more) are ${fmtPct(a.long_term_share_of_spells_pct)} of spells but ${fmtPct(a.long_term_share_of_days_pct)} of days lost.`}
        how="Share of working days lost by recorded reason, January 2024 to September 2026."
        view={v.absenceReasons(data)}
      />
    </div>
  );
}

export function MethodTab({ data }: { data: DashboardData }) {
  const last = data.turnover.headcount_monthly.at(-1)!;
  return (
    <div className="space-y-4">
      <ChartCard
        title={`${data.kpis.headcount.toLocaleString('en-GB')} colleagues at 30 September 2026, counted one month at a time`}
        why={`The first check on the data: headcount is counted one month at a time, never summed across months. ${data.kpis.headcount.toLocaleString('en-GB')} colleagues at ${last.month === '2026-09' ? '30 September 2026' : last.month}, matching the colleagues hired by then and not yet left. Stores hold about two thirds of the workforce.`}
        how="Rows of fact_headcount_monthly with headcount_flag, counted per month and site type."
        view={v.headcountByMonth(data)} height={280}
      />
      <div className="grid gap-4 xl:grid-cols-2">
        <List title="How the numbers are measured" items={data.method} />
        <List title="What the data cannot show" items={data.caveats} />
      </div>
    </div>
  );
}

export function PayTab({ data }: { data: DashboardData }) {
  const p = data.pay;
  const f = facts(data);
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi label="Median gap" value={fmtPct(p.median_gap_pct)} caption={`men £${p.median_male.toFixed(2)}, women £${p.median_female.toFixed(2)} an hour`} tone="warn" />
        <Kpi label="Mean gap" value={fmtPct(p.mean_gap_pct)} caption="same snapshot" tone="warn" />
        <Kpi label="Gap with men's grade mix" value={fmtPct(p.gap_with_equal_grade_mix_pct)} caption="women's grades reweighted to match men's" />
        <Kpi label="Women in the lowest pay quartile" value={fmtPct(p.quartiles_women_pct.Lower)} caption={`${fmtPct(p.women_pct)} of all colleagues`} />
      </div>
      <div className="grid gap-4 xl:grid-cols-3">
        <ChartCard
          title="Within a grade, men and women are paid the same"
          why={`Among the grades where most colleagues work, no gap is above ${fmtPct(f.maxGradeGap)}, against ${fmtPct(p.median_gap_pct)} for the company.`}
          how="(Men's median − women's median) ÷ men's median, hourly_rate. G8 (one colleague) left out; G7 has six."
          view={v.gapByGrade(data)}
        />
        <ChartCard
          title={`Women are ${fmtPct(f.womenG1)} of the lowest-paid grade and ${fmtPct(f.womenSeniorPct)} of G5 and above`}
          why="G1 is the store colleague grade."
          how={`Colleagues in post on ${p.snapshot}, month-end headcount.`}
          view={v.womenByGrade(data)}
        />
        <ChartCard
          title={`Distribution centres, where operatives earn more, are ${fmtPct(f.menAtDcPct)} men`}
          why="Distribution centre operatives are grade G2, store colleagues G1."
          how="Same snapshot. The table adds the median hourly rate."
          view={v.womenBySite(data)}
        />
      </div>
      <p className="text-xs text-muted">
        Measured at one snapshot ({p.snapshot}, {p.colleagues.toLocaleString('en-GB')} colleagues) on base hourly pay, without shift premiums or bonus, so this is not the statutory gender pay gap calculation.
      </p>
    </div>
  );
}
