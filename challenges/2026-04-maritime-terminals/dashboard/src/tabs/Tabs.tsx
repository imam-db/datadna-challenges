import { ChartCard, DataTable, Kpi } from '../components/Card';
import { Decision, type Action } from '../components/Decision';
import { LineupCard } from '../components/Lineup';
import { ciRange } from '../lib/panels';
import type { DashboardData, Item } from '../lib/types';
import * as v from '../lib/views';

type Props = { data: DashboardData };
const count = (x: number) => x.toLocaleString('en-GB');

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
  const [first, clock, fastest, growth, record] = data.recommendations_short;
  const { gap, replay } = data.terminals;
  const bins = data.causes.shape.bins.map((b) => b.movements);
  const lead: Action = {
    ...first, value: `${Math.round(gap.as_big)} in 100`,
    unit: `random shuffles put the slowest and fastest terminals at least as far apart as the real ${gap.hours} hours`, href: '#terminals', link: 'Find the real ranking',
  };
  const next: Action[] = [
    { ...clock, value: '0 to 1,000 h', unit: `is how long a movement takes: ${Math.min(...bins)} to ${Math.max(...bins)} movements in every step of 50 hours`, href: '#causes', link: 'See the durations' },
    { ...fastest, value: `${v.signed(replay.hours)} h`, unit: `is how the ten fastest of 2021–22 did in 2023–24 against the other 40 (95% CI ${ciRange(replay.ci, 1)}); before, they were ${Math.abs(replay.promised)} hours faster`, href: '#terminals', link: 'See both periods' },
    { ...growth, value: `+${Math.round(data.suez.growth.pct)}%`, unit: `movements a year from 2021 to 2024 (95% CI ${ciRange(data.suez.growth.ci, 0)}%)`, href: '#suez', link: 'See the volume' },
  ];
  return (
    <Decision first={lead} heading="Before the Q1 2025 review" next={next}>
      Also: <strong className="font-medium text-body">{record.title}</strong> {record.text}
    </Decision>
  );
}

export function SummaryTab({ data }: Props) {
  const { overall, gap } = data.terminals;
  const { model } = data.causes;
  const years = data.suez.years;
  return (
    <div className="space-y-4">
      <Plan data={data} />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Average movement" value={`${Math.round(overall.mean)} hours`} caption={`95% CI ${ciRange(overall.ci, 0)}; the brief’s 15% target is ${Math.round(overall.target)} hours less`} />
        <Kpi label="Slowest to fastest terminal" value={`${Math.round(gap.hours)} hours`} caption={`apart; ${Math.round(gap.shuffled)} hours in shuffled data`} />
        <Kpi label="Error, all factors known" value={`${Math.round(model.error)} hours`} caption={`when predicting a movement; always guessing the average misses by ${Math.round(model.baseline)}`} />
        <Kpi label="Movements in 2024" value={count(years[years.length - 1].movements)} caption={`${count(years[0].movements)} in 2021`} />
      </div>
      <div className="grid gap-4 lg:grid-cols-5">
        <ChartCard
          className="lg:col-span-3" height={320} title="Luck alone puts terminals further apart than they are" view={v.gapHistogram(data)}
          why="The gap between the slowest and the fastest of the 50 terminals, in 5,000 random shuffles of the same durations. The real gap sits left of the middle."
          how="Each shuffle deals the 15,000 durations out to the movements at random. Bars are steps of 5 hours."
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

export function TerminalsTab({ data }: Props) {
  const { terminals: t, overall, outside, gap, detect, replay, repeat } = data.terminals;
  return (
    <div className="space-y-4">
      <LineupCard data={data.terminals} mean={overall.mean} asBig={gap.as_big} />
      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard
          height={400} title={`${t.length - outside.length} of ${t.length} terminals stay inside the range of chance`} view={v.terminalRange(data)}
          why={`Between the dashed lines is where luck alone puts 95% of averages. ${outside.join(' and ')} are just outside, and two or three of 50 are expected there. A terminal ${Math.round(detect.hours)} hours (${Math.round(detect.pct)}%) slower than the rest would have been seen four times out of five.`}
          how="Average duration by number of movements. Range: overall average ± 1.96 × standard deviation ÷ √movements."
        />
        <ChartCard
          height={400} title="The ten fastest terminals of 2021–22 did not stay fast" view={v.repeatScatter(data)}
          why={`They had been ${Math.abs(replay.promised)} hours faster than the other 40, then were ${replay.hours.toFixed(1)} hours slower (95% CI ${ciRange(replay.ci, 1)}). If some terminals were truly faster, the dots would rise from left to right (r = ${v.signed(repeat.r, 2)}, 95% CI ${ciRange(repeat.ci, 2)}).`}
          how="Dashed lines: the overall average."
        />
      </div>
    </div>
  );
}

export function CausesTab({ data }: Props) {
  const { tests, smallest, night, shape, groups } = data.causes;
  const passenger = groups.find((g) => g.group === 'Passenger')!;
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <ChartCard
        height={620} title="No ship, shift, hub or cargo size comes near the 15% target" view={v.effects(data)}
        why={`Night movements are ${Math.abs(night.hours)} hours shorter, not longer, and the interval includes zero. Passenger ships take ${passenger.diff} hours longer, the only interval of ${groups.length} that leaves out zero, where luck gives one.`}
        how="Dots: average difference from all other movements. Lines: 95% intervals. Dashed: 15% less than the average movement. Age: of the ship, in years. Cargo: containers moved, in four equal groups."
      />
      <div className="space-y-4">
        <ChartCard
          height={250} title="Every duration from 0 to 1,000 hours is equally common" view={v.durationShape(data)}
          why={`Real handling times gather around a typical value. Here ${count(shape.under_24)} movements took under a day and ${count(shape.over_30_days)} more than 30 days, so the first thing to check is what the clock measures.`}
          how={`Movements by duration. An even spread would give ${shape.expected} a bar; the differences are within chance (p = ${shape.p.toFixed(2)}).`}
        />
        <section className="rounded-xl border border-line bg-surface p-4">
          <h3 className="mb-1 text-sm font-medium text-body">None of nine factors separates durations more than chance</h3>
          <p className="mb-3 text-xs leading-relaxed text-muted">
            The lowest p-value is {smallest.p.toFixed(3)}, for {smallest.factor.toLowerCase()}. With nine tests, one comes out that low {smallest.chance}% of the time.
          </p>
          <DataTable caption="Shuffle test of each factor" columns={['Factor', 'Groups', 'p-value']} rows={[...tests].sort((a, b) => a.p - b.p).map((t) => [t.factor, t.groups, t.p.toFixed(3)])} />
          <p className="mt-2 font-mono text-[11px] leading-relaxed text-muted">p-value: the share of shuffles that separates the groups at least as much as the real data. Below 0.05 would be worth a second look.</p>
        </section>
      </div>
    </div>
  );
}

export function SuezTab({ data }: Props) {
  const { windows, week_band: band, detect, growth, years, months, hubs, outside_hours } = data.suez;
  const { blockage, after } = windows;
  const perHub = hubs.map((h) => h.movements);
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <ChartCard
        className="lg:col-span-2" height={280} title="The week the Suez Canal was blocked looks like any other" view={v.weeks2021(data)}
        why={`${blockage.movements} movements from 23 to 29 March 2021, against ${blockage.expected} expected, and ${after.movements} in the four weeks after, against ${after.expected}. One week is a small sample: a change under about ${detect.movements_pct}% could go unseen, a standstill could not.`}
        how={`Movements a week in 2021. Grey band: where chance puts 95% of weeks, ${Math.ceil(band.low)} to ${Math.floor(band.high)}.`}
      />
      <ChartCard
        height={280} title={`Movements rose ${Math.round(growth.pct)}% in three years`} view={v.yearVolume(data)}
        why={`The one change that is certain (95% CI ${ciRange(growth.ci, 0)}%). The average movement took ${years[0].hours} hours in 2021 and ${years[years.length - 1].hours} in 2024, a difference within chance.`}
        how="Movements by year."
      />
      <ChartCard
        height={280} title="No hub slowed down clearly after the blockage" view={v.hubEffects(data)}
        why={`Average duration from 23 March to 26 April 2021 against the rest of 2021. Every interval includes zero, and they are wide: ${Math.min(...perHub)} to ${Math.max(...perHub)} movements a hub.`}
        how="Dots: difference in the average. Lines: 95% intervals."
      />
      <ChartCard
        className="lg:col-span-2" height={300} title={`Durations stay inside the range of chance in ${months.length - outside_hours.length} of ${months.length} months`} view={v.monthHours(data)}
        why="Two or three months of 48 are expected outside it. Neither of the two is near the blockage of March 2021."
        how="Average duration by month. Grey band: overall average ± 1.96 × standard deviation ÷ √movements."
      />
    </div>
  );
}

export function MethodTab({ data }: Props) {
  const { cells } = data.suez;
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <ChartCard
        height={340} title="Nowhere do clearly more groups stand out than luck would give" view={v.outsideChance(data)}
        why="Compare enough groups and some will look slow. One in 20 falls outside its 95% range by chance, so the count matters more than any single name."
        how={`Number of groups in brackets. Regional hub in a month: ${cells.outside} against ${cells.expected} is within chance (p = ${cells.p.toFixed(2)}).`}
      />
      <List title="Recommendations in full" items={data.recommendations} />
      <Notes title="How the numbers are measured" items={data.method} />
      <Notes title="What the data cannot show" items={data.caveats} />
    </div>
  );
}
