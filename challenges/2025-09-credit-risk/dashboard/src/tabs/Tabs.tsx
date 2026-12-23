import { useState } from 'react';
import { ChartCard, Kpi } from '../components/Card';
import { Decision, type Action } from '../components/Decision';
import { RuleTester } from '../components/RuleTester';
import { ciRange } from '../lib/panels';
import { PROFILES, test } from '../lib/rules';
import type { DashboardData, Item, RuleId } from '../lib/types';
import * as v from '../lib/views';

type Props = { data: DashboardData };
const num = (x: number) => x.toLocaleString('en-GB');
const pc = (x: number) => (x === 100 ? '100%' : `${x.toFixed(1)}%`);
const grade = (data: DashboardData, g: string) => data.price.grades.find((x) => x.grade === g)!;
const band = (data: DashboardData, name: string) => data.lines.by_share.find((b) => b.band === name)!;

function List({ title, items, className = '' }: { title: string; items: Item[]; className?: string }) {
  return (
    <section className={`rounded-xl border border-line bg-surface p-4 ${className}`}>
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

function Notes({ title, items }: { title: string; items: Item[] }) {
  return (
    <section className="rounded-xl border border-line bg-surface p-4">
      <h3 className="mb-3 text-sm font-medium text-body">{title}</h3>
      <dl className="space-y-3 text-[13px] leading-relaxed">
        {items.map((it) => (
          <div key={it.title}>
            <dt className="font-medium text-body">{it.title}</dt>
            <dd className="text-muted">{it.text}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function Plan({ data }: Props) {
  const [refuse, smaller, price, past, first] = data.recommendations_short;
  const { narrow, blunt } = data.rules;
  const e = grade(data, 'E');
  const d = data.fairness.past.find((p) => p.grade === 'D')!;
  const lead: Action = {
    ...refuse, value: `${narrow.good_refused} instead of ${num(blunt.good_refused)}`,
    unit: `good borrowers refused, against refusing every loan of grade D to G or over 30% of income. Defaults avoided: ${narrow.avoided_pct}% instead of ${blunt.avoided_pct}%`, href: '#rules', link: 'Try the rules yourself',
  };
  const next: Action[] = [
    { ...smaller, value: `${pc(data.lines.rent_over.pct)} → ${pc(data.lines.rent_26_30.pct)}`, unit: 'of renters default with a loan over 30% of income, and with one of 26 to 30%', href: '#defaults', link: 'See the cliff' },
    { ...price, value: `${pc(e.rate_after)} → ${pc(e.need_after)}`, unit: `interest a grade E loan pays, and what it needs to break even if ${data.price.lost}% of a failed loan is lost`, href: '#price', link: 'See every grade' },
    { ...past, value: `${pc(d.yes.pct)} and ${pc(d.no.pct)}`, unit: 'of grade D loans default, with and without a past default', href: '#fairness', link: 'See who gets refused' },
  ];
  return (
    <Decision first={lead} heading="What to do next" next={next}>
      Also: <strong className="font-medium text-body">{first.title}</strong> {first.text}
    </Decision>
  );
}

export function SummaryTab({ data }: Props) {
  const { narrow, blunt, bad, total } = data.rules;
  const { all, homes } = data.lines;
  const own = homes.find((h) => h.home === 'OWN')!;
  return (
    <div className="space-y-4">
      <Plan data={data} />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Loans that default" value={`${pc(all.pct)}`} caption={`${num(bad)} of ${num(total)} (95% CI ${ciRange(all.ci, 1)})`} />
        <Kpi label="Left after six profiles" value={`${pc(narrow.left.pct)}`} caption={`of the other loans default (95% CI ${ciRange(narrow.left.ci, 1)})`} />
        <Kpi label="Default, grade D" value={`${pc(grade(data, 'D').before.pct)}`} caption={`${pc(grade(data, 'C').before.pct)} for grade C, one step better`} />
        <Kpi label="Safest group" value={`${own.k} defaults`} caption={`in ${num(own.n)} loans to outright homeowners with grade A to C and an income of $20,000 or more`} />
      </div>
      <div className="grid gap-4 lg:grid-cols-5">
        <ChartCard
          className="lg:col-span-3" height={340} title="Six profiles avoid defaults without refusing good borrowers" view={v.compareRules(data)}
          why={`The two usual cut-offs avoid ${num(blunt.avoided - narrow.avoided)} more defaults and refuse ${num(blunt.good_refused)} people who repaid, ${blunt.good_pct}% of all of them.`}
          how="Loans. Two cut-offs: every loan of grade D to G or over 30% of a year’s income. The table has each cut-off alone."
        />
        <List className="lg:col-span-2" title="Top findings" items={data.short} />
      </div>
      <details className="rounded-xl border border-line bg-surface p-4">
        <summary className="cursor-pointer text-sm font-medium text-body">Findings and recommendations in full</summary>
        <div className="mt-3 grid gap-4 lg:grid-cols-2">
          <List title="Findings" items={data.findings} />
          <List title="Recommendations" items={data.recommendations} />
        </div>
      </details>
    </div>
  );
}

export function DefaultsTab({ data }: Props) {
  const { rent_over, homes, purposes } = data.lines;
  const by = (h: string) => homes.find((x) => x.home === h)!;
  const debt = purposes.find((p) => p.purpose === 'DEBTCONSOLIDATION')!, medical = purposes.find((p) => p.purpose === 'MEDICAL')!;
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <ChartCard
        className="lg:col-span-2" height={320} title="Past 30% of income, every renter defaulted" view={v.byShare(data)}
        why={`All ${num(rent_over.n)} of them. Just under the line it is ${pc(band(data, '26–30%').rent.pct)}. For everyone else the same step goes from ${pc(band(data, '26–30%').other.pct)} to ${pc(band(data, '31–35%').other.pct)}.`}
        how="Default by the size of the loan against a year’s income. The table has 95% intervals."
      />
      <ChartCard
        height={320} title="Default almost triples between grades C and D" view={v.byGrade(data)}
        why={`From ${pc(grade(data, 'C').before.pct)} to ${pc(grade(data, 'D').before.pct)}. The steps from A to C are small next to it.`}
        how="Share of loans that defaulted, by the grade the bank gave."
      />
      <ChartCard
        height={320} title="With a weak grade, owning the home outright changes the outcome" view={v.byPurpose(data)}
        why={`All ${debt.mortgage.n} refinancing loans and all ${medical.mortgage.n} medical loans failed where the home has a mortgage. Where it is owned outright, ${pc(debt.own.pct)} and ${pc(medical.own.pct)} did, from fewer than 60 loans each.`}
        how="Grades D to G. The table has renters and 95% intervals."
      />
      <ChartCard
        className="lg:col-span-2" height={210} title="No outright homeowner with a good grade defaulted" view={v.byHome(data)}
        why={`0 of ${num(by('OWN').n)}, so the true rate is very likely under ${pc(by('OWN').ci[1])}. Renters with the same grades: ${pc(by('RENT').pct)}.`}
        how="Grades A to C with an income of $20,000 or more."
      />
    </div>
  );
}

export function RulesTab({ data }: Props) {
  const [on, setOn] = useState<RuleId[]>([...PROFILES]);
  const result = test(data.rules, on);
  const { narrow, model, profiles } = data.rules;
  const same = model.find((m) => m.top === narrow.refused_pct)!;
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <RuleTester on={on} onChange={setOn} result={result} usual={data.lines.all.pct} />
      <ChartCard
        height={440} title="Six profiles do as well as a model can" view={v.frontier(data, result)}
        why={`Higher is safer, further left is fairer. A model that refuses as many loans avoids ${same.avoided_pct}% of defaults and refuses ${same.good_refused} good borrowers. Your own choice of rules appears here too.`}
        how="Model: gradient boosting that scored each loan without having seen it. Each grey dot refuses more loans."
      />
      <ChartCard
        className="lg:col-span-2" height={300} title="In all six profiles, every loan defaulted" view={v.profiles(data)}
        why={`The first three cover ${num(profiles.slice(0, 3).reduce((s, p) => s + p.new, 0))} of the ${num(narrow.refused)} loans. Real loans never fail without exception: in this scenario the outcomes were written by rules.`}
        how="Loans that fit each profile, all defaulted. Some fit more than one. The full wording is in the tester and in the table."
      />
    </div>
  );
}

export function PriceTab({ data }: Props) {
  const d = grade(data, 'D'), e = grade(data, 'E'), f = grade(data, 'F'), g = grade(data, 'G');
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <ChartCard
        height={360} title="No interest rate pays for grades D to F as they are" view={v.priceBefore(data)}
        why={`Grade D pays ${pc(d.rate)} and would need ${pc(d.need_before)} for a year. Even if only 40% of a failed loan is lost, it would need ${pc(d.need_before_40)}. Grade G is left out: ${g.before.k} of its ${g.before.n} loans failed.`}
        how={`Average interest by grade, and the interest at which repaid loans cover failed ones when ${data.price.lost}% of a failed loan is lost.`}
      />
      <ChartCard
        height={360} title="Without the six profiles, grade D almost pays for itself" view={v.priceAfter(data)}
        why={`It needs ${pc(d.need_after)} and pays ${pc(d.rate_after)}. E and F still fall short: ${pc(e.rate_after)} against ${pc(e.need_after)}, and ${pc(f.rate_after)} against ${pc(f.need_after)}. Grades A to C pay more than they need.`}
        how="The same, for the loans outside the six profiles. Another scale than the chart before it. The table has a lower loss too."
      />
    </div>
  );
}

export function FairnessTab({ data }: Props) {
  const { homes, incomes, past_all, owners_refused } = data.fairness;
  const own = homes.find((h) => h.name === 'Own outright')!, rent = homes.find((h) => h.name === 'Rent')!;
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <ChartCard
        height={280} title="The usual cut-offs refuse the safest borrowers most" view={v.refusedByHome(data)}
        why={`Of the outright homeowners who repaid, ${pc(own.pct)} would be refused; of the renters who repaid, ${pc(rent.pct)}. Among the owners it refuses, only ${pc(owners_refused.pct)} defaulted.`}
        how="Refused by grade D to G or a loan over 30% of income. The six profiles refuse no one who repaid."
      />
      <ChartCard
        height={280} title="Good borrowers on modest incomes are refused more often" view={v.refusedByIncome(data)}
        why={`${pc(incomes[1].pct)} with $20,000 to $34,999 a year, against ${pc(incomes[4].pct)} with $75,000 or more. Under $20,000 few repaid at all, so few good borrowers are left to refuse.`}
        how="The share of borrowers who repaid that the two cut-offs would refuse, by yearly income."
      />
      <ChartCard
        className="lg:col-span-2" height={300} title="Within a grade, a past default adds nothing" view={v.pastDefault(data)}
        why={`Over all loans it looks important: ${pc(past_all.yes.pct)} default with one and ${pc(past_all.no.pct)} without. But the grade already counts it: no one with a past default has an A or B.`}
        how="Dots: share that defaulted. Lines: 95% intervals. Grade G has too few loans to compare."
      />
    </div>
  );
}

export function MethodTab({ data }: Props) {
  const country = data.columns.groups.filter((g) => g.column === 'Country').map((g) => g.pct);
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <ChartCard
        height={480} title="The columns added for the challenge say nothing about default" view={v.columnSpread(data)}
        why="A useful column splits loans into groups that default at different rates. The groups differ by 54 points for the grade and by 11 or more for every other original column but age; in the added columns by no more than chance gives."
        how="Percentage points between the group that defaults least and the one that defaults most, for groups of at least 300 loans."
      />
      <ChartCard
        height={480} title="So this file cannot compare countries, genders or jobs" view={v.addedGroups(data)}
        why={`Default is ${pc(Math.min(...country))} to ${pc(Math.max(...country))} in every country. Equal rates here are no proof of equal treatment: the labels were handed out at random.`}
        how="Dots: share that defaulted. Lines: 95% intervals."
      />
      <Notes title="How the numbers are measured" items={data.method} />
      <Notes title="What the data cannot show" items={data.caveats} />
    </div>
  );
}
