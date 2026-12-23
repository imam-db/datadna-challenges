import { ChartCard, Kpi } from '../components/Card';
import { Decision, type Action } from '../components/Decision';
import { ciRange } from '../lib/panels';
import type { DashboardData, Item } from '../lib/types';
import * as v from '../lib/views';

type Props = { data: DashboardData };
const last = <T,>(list: T[]) => list[list.length - 1];
const pct = (x: { pct: number }) => `${x.pct.toFixed(1)}%`;
const in2019 = <T extends { year: number }>(list: T[]) => list.find((y) => y.year === 2019)!;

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
  const [newborns, stays, fair, lost, flag] = data.recommendations_short;
  const { gain, adults } = data.cats;
  const { speed } = data.dogs;
  const { dog } = data.space.stay;
  const lead: Action = {
    ...newborns, value: `${Math.round(gain.per_year)} a year`,
    unit: `more kittens would leave alive (95% CI ${ciRange(gain.ci, 0)}) if late arrivals did as well as spring ones of the same age and condition`, href: '#kittens', link: 'See where the gap is',
  };
  const next: Action[] = [
    { ...stays, value: `${dog.over60_days}%`, unit: `of all dog days in care go to the ${Math.round(dog.over60_pct)}% of dogs that stay 60 days or more`, href: '#space', link: 'See the long stays' },
    { ...fair, value: `${in2019(adults.adjusted).pct}% → ${last(adults.adjusted).pct}%`, unit: `of adult cats leave alive, 2019 to 2025, for the same mix of cats; as recorded it fell from ${pct(in2019(adults.raw))} to ${pct(last(adults.raw))}`, href: '#adults', link: 'Compare both rates' },
    { ...lost, value: `${speed.mean} days`, unit: `is the average stay of a lost dog that goes home; others that leave alive stay ${speed.other_mean}`, href: '#adults', link: 'See lost dogs' },
  ];
  return (
    <Decision first={lead} heading="What to do next" next={next}>
      Also: <strong className="font-medium text-body">{flag.title}</strong> {flag.text}
    </Decision>
  );
}

export function SummaryTab({ data }: Props) {
  const { before, after, season, adults } = data.cats;
  const { early, recent, fall } = data.dogs;
  return (
    <div className="space-y-4">
      <Plan data={data} />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Young kittens leaving alive" value={`${after.pct}%`} caption={`since 2021 (95% CI ${ciRange(after.ci, 1)}); ${before.pct}% in 2017–18`} />
        <Kpi label="Arriving July to November" value={`${season.late.pct}%`} caption={`of young kittens leave alive; ${pct(season.spring)} of those from March to June`} />
        <Kpi label="Adult cats leaving alive" value={pct(last(adults.raw))} caption={`in 2025, ${in2019(adults.raw).pct}% in 2019; level for the same mix of cats`} />
        <Kpi label="Lost dogs back home" value={`${recent.pct}%`} caption={`in 2023–25, ${early.pct}% in 2017–19; ${Math.abs(fall.same_mix)} of the ${Math.abs(fall.raw)} points remain for the same mix of dogs`} />
      </div>
      <div className="grid gap-4 lg:grid-cols-5">
        <ChartCard
          className="lg:col-span-3" height={340} title="More young kittens leave alive, fewer adult cats do" view={v.liveRelease(data)}
          why="Kittens under 8 weeks old overtook adult cats in 2020. More of the adult cats now arrive ill or injured; for the same mix of cats, their rate is level with 2019. Dogs stayed above 90% throughout (in the table)."
          how="Share of animals that leave alive, by year of leaving. 2025 runs to 26 November. The scale starts at 50%."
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

export function KittensTab({ data }: Props) {
  const { kittens, weeks, gain, season, deaths } = data.cats;
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <ChartCard
        height={300} title={`In the first week of life, ${Math.round(weeks[0].late.pct)}% of late arrivals leave alive against ${Math.round(weeks[0].spring.pct)}% in spring`} view={v.byAge(data)}
        why={`If late kittens did as well as spring ones of the same age and condition, about ${Math.round(gain.per_year)} more a year would leave alive (95% CI ${ciRange(gain.ci, 0)}).`}
        how="Kittens that arrived in 2021 to 2025. Dots: share that left alive. Lines: 95% intervals. The scale starts at 40%."
      />
      <ChartCard
        height={300} title="Kittens that arrive from July to November do worse" view={v.byMonth(data)}
        why={`${season.late.pct}% leave alive, against ${pct(season.spring)} from March to June. Young kittens are ${deaths.groups['Under 8 weeks']} of the ${deaths.total.toLocaleString('en-GB')} cats that did not leave alive in 2023–25, the largest group.`}
        how="By month of arrival, 2021 to 2025. Dots: share that left alive. Lines: 95% intervals. The scale starts at 60%."
      />
      <ChartCard
        height={280} title="The late-season gap came back every year but 2022" view={v.seasonByYear(data)}
        why="One bad autumn does not explain it. The records do not say what does: tired foster homes, full rooms and disease all fit."
        how="By year of arrival. Dots: share that left alive. Lines: 95% intervals. The scale starts at 60%."
      />
      <ChartCard
        height={280} title={`Euthanasia for being too young fell from ${kittens[0].underage} to ${last(kittens).underage} a year`} view={v.tooYoung(data)}
        why={`Most of the rise in young kittens leaving alive, from ${data.cats.before.pct}% to ${data.cats.after.pct}%, comes from this. The records show the change, not the decision behind it.`}
        how="Kittens under 8 weeks old put down for “under age or weight”, by year. 2025 runs to 26 November."
      />
    </div>
  );
}

export function AdultsTab({ data }: Props) {
  const { adults } = data.cats;
  const { fall, ways, live, behaviour, speed } = data.dogs;
  const now = last(behaviour);
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <ChartCard
        height={300} title="For the same mix of cats, 2025 is level with 2019" view={v.adultCats(data)}
        why={`As recorded, adult cats fell from ${pct(in2019(adults.raw))} to ${pct(last(adults.raw))} leaving alive. Like for like the rate went from ${in2019(adults.adjusted).pct}% to ${last(adults.adjusted).pct}%. The drop from ${adults.adjusted.find((y) => y.year === 2024)!.pct}% in 2024 is larger than luck, and the mix does not explain it.`}
        how="Like for like: each condition and age counts for the same share every year. The scale starts at 50%."
      />
      <ChartCard
        height={300} title="Two in three adult cats now arrive ill or injured" view={v.sickOnArrival(data)}
        why={`${pct(last(adults.sick))} in 2025, ${pct(in2019(adults.sick))} in 2019. Part of the rise may be stricter labels: if mild illness used to pass as normal, both groups look better now.`}
        how="Condition recorded by staff on arrival, cats of one year and older, by year of leaving."
      />
      <ChartCard
        height={300} title="Most of the fall in lost dogs going home is a change in the dogs" view={v.lostDogs(data)}
        why={`From 2017–19 to 2023–25 the share fell by ${Math.abs(fall.raw)} points. With the same mix of dogs it fell by ${Math.abs(fall.same_mix)} (95% CI ${ciRange([-fall.same_mix_ci[1], -fall.same_mix_ci[0]], 1)}). More puppies arrive now, and more dogs come in over the counter.`}
        how="Stray dogs back with their owner. Like for like: age, who found the dog and condition count the same every year. The scale starts at 10%."
      />
      <ChartCard
        height={300} title="Lost dogs now leave by adoption twice as often as by going home" view={v.waysOut(data)}
        why={`Adoption rose from ${Math.round(ways.adopted[0].pct)}% to ${Math.round(last(ways.adopted).pct)}%, so ${last(live).pct}% still leave alive. Going home is quicker: ${speed.within_3}% of those dogs are back within three days.`}
        how="Stray dogs by year of leaving. The table adds transfers and rescue groups."
      />
      <ChartCard
        className="lg:col-span-2" height={260} title="Dogs put down for behaviour are back near the numbers of 2017 and 2018" view={v.behaviour(data)}
        why={`${now.behaviour} of ${now.n} dogs put down in 2025. In 2020 and 2021 there were ${behaviour[3].behaviour} and ${behaviour[4].behaviour}, when fewer dogs arrived.`}
        how="Reason recorded at euthanasia. Behaviour includes aggression. 2025 runs to 26 November."
      />
    </div>
  );
}

export function SpaceTab({ data }: Props) {
  const { stay, in_care } = data.space;
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <ChartCard
        height={260} title="One dog in nine takes almost two thirds of the dog days" view={v.longStays(data)}
        why={`Half of all dogs leave within ${stay.dog.median} days. The ${Math.round(stay.dog.over60_pct)}% that stay 60 days or more take ${Math.round(stay.dog.over60_days)}% of the days in care, so a shorter long stay frees the most room.`}
        how="Animals that left in 2023 to 2025. Long stays: 60 days or more."
      />
      <ChartCard
        height={260} title="Kittens arrive from April to October, dogs all year" view={v.arrivals(data)}
        why="The kitten season can be planned for. Half of it falls after June, when young kittens do worse."
        how="Arrivals in an average month, 2017 to 2024."
      />
      <ChartCard
        className="lg:col-span-2" height={300} title={`Dogs in care: ${in_care['2025']} on average in 2025, against ${in_care['2019']} in 2019`} view={v.inCare(data)}
        why="The number of cats follows the kitten season. The number of dogs stepped up in 2022 and has stayed there."
        how="Animals in care on the first of each month, from 2018. The records start in January 2017, so earlier counts would miss animals."
      />
    </div>
  );
}

export function MethodTab({ data }: Props) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <ChartCard
        className="lg:col-span-2" height={260} title="The records match what the city reported" view={v.cityCheck(data)}
        why="The city published how many animals it placed in homes in 2018 and 2022. Counting the same in this file gives almost the same numbers."
        how="Adoptions, including foster to adopt. City figures: Long Beach press release of 18 January 2023."
      />
      <Notes title="How the numbers are measured" items={data.method} />
      <Notes title="What the data cannot show" items={data.caveats} />
    </div>
  );
}
