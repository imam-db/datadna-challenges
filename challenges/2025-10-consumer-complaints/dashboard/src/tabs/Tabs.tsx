import { ChartCard, Kpi } from '../components/Card';
import { Decision, type Action } from '../components/Decision';
import { ciRange } from '../lib/panels';
import type { DashboardData, Item } from '../lib/types';
import * as v from '../lib/views';

type Props = { data: DashboardData };
const num = (x: number) => x.toLocaleString('en-GB');
const issue = (data: DashboardData, name: string) => data.volume.relief.issues.find((x) => x.issue === name)!.money;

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
  const [examine, alarm, fees, rush, rank] = data.recommendations_short;
  const { rise } = data.fraud;
  const { first_alarm: first, peak_week: peak } = data.late;
  const { order } = data.volume;
  const lead: Action = {
    ...examine, value: `${Math.round(rise.all.before)} → ${Math.round(rise.all.now)} a month`,
    unit: `complaints about accounts and cards opened in someone's name, 2018–21 against March 2022 to June 2023: ${rise.all.times} times as many (95% CI ${ciRange(rise.all.ci, 1)})`, href: '#opened', link: 'See where they come from',
  };
  const next: Action[] = [
    { ...alarm, value: `${first.pct}% → ${peak.pct}%`, unit: 'of answers were late in the week the alarm would have rung, and four weeks later', href: '#late', link: 'See the alarm' },
    { ...fees, value: `${issue(data, 'Fees or interest').pct}%`, unit: `of complaints about card fees or interest end with money back; ${data.volume.relief.all.pct}% of all complaints do`, href: '#money', link: 'See who gets money back' },
    { ...rush, value: `${order.peak} in a day`, unit: `came the day after the regulator's order of July 2023; ${order.usual} is usual`, href: '#peaks', link: 'See both events' },
  ];
  return (
    <Decision first={lead} heading="What to do next" next={next}>
      Also: <strong className="font-medium text-body">{rank.title}</strong> {rank.text}
    </Decision>
  );
}

export function SummaryTab({ data }: Props) {
  const { rise, share_now } = data.fraud;
  const { peak_month, usual, waves } = data.late;
  const { relief, total } = data.volume;
  return (
    <div className="space-y-4">
      <Plan data={data} />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Opened in their name" value={`${share_now.pct}%`} caption={`of complaints, March 2022 to June 2023; ${rise.all.times} times as many a month as in 2018–21`} />
        <Kpi label="Late answers at the peak" value={`${peak_month.pct}%`} caption={`in June 2021 (95% CI ${ciRange(peak_month.ci, 1)}); ${usual.pct}% before 2021, ${waves.second.pct}% early in 2023`} />
        <Kpi label="Closed with money back" value={`${relief.all.pct}%`} caption={`of all complaints; ${issue(data, 'Fees or interest').pct}% of those about card fees or interest`} />
        <Kpi label="Complaints in 2022" value={num(total['2022'])} caption={`${num(total['2018'])} in 2018, the first whole year`} />
      </div>
      <div className="grid gap-4 lg:grid-cols-5">
        <ChartCard
          className="lg:col-span-3" height={340} title="Accounts opened in someone’s name took off in 2022" view={v.openedInTheirName(data)}
          why={`Customers report a bank account or card they never asked for. All other complaints grew ${rise.other.times} times over the same years, so a general rise does not explain it.`}
          how="Complaints by quarter, July 2017 to June 2023."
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

export function OpenedTab({ data }: Props) {
  const { rise, answers, states } = data.fraud;
  const state = (code: string) => states.find((s) => s.kind === 'account' && s.state === code)!;
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <ChartCard
        className="lg:col-span-2" height={300} title="Cards rose first, bank accounts followed and went higher" view={v.accountsAndCards(data)}
        why={`Bank accounts went from ${rise.account.before} to ${rise.account.now} a month (${rise.account.times} times), cards from ${rise.card.before} to ${rise.card.now} (${rise.card.times} times). The last point, July 2023, also holds complaints that followed news of a regulator’s order.`}
        how="Complaints by month, July 2020 to July 2023. The rates compare 2018–21 with March 2022 to June 2023."
      />
      <ChartCard
        height={340} title="Pennsylvania and Michigan send a quarter of the bank-account cases" view={v.byState(data)}
        why={`They are ${state('PA').times} and ${state('MI').times} times over their usual share. That fits waves aimed at certain places better than cases spread over all customers. California is far under its share.`}
        how="The eight states with the most bank-account cases, March 2022 to June 2023, against the bank’s other complaints in the same months."
      />
      <ChartCard
        height={340} title="Card cases get corrected twice as often as account cases" view={v.answers(data)}
        why={`Money is rarely the point: the damage is a false record. The bank corrected something in ${answers.card.fixed.pct}% of the card cases and ${answers.account.fixed.pct}% of the account cases. The rest got an explanation.`}
        how="How the bank closed complaints from March 2022 to June 2023. The table has 95% intervals."
      />
    </div>
  );
}

export function LateTab({ data }: Props) {
  const { first_alarm, peak_week, alarm_weeks, weeks_since, total, usual, products } = data.late;
  const first = (name: string) => products.find((p) => p.product.startsWith(name))!.first;
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <ChartCard
        className="lg:col-span-2" height={320} title="A weekly alarm would have rung four weeks before the peak" view={v.lateByWeek(data)}
        why={`${first_alarm.pct}% of answers were late in the week of ${v.dayName(first_alarm.week)}, and ${peak_week.pct}% in the week of ${v.dayName(peak_week.week)}. From the first alarm to May 2023 it would have rung in ${alarm_weeks} of ${weeks_since} weeks.`}
        how="Answers marked not timely by the regulator, by the week the bank received the complaint. Alarm: three standard deviations over the level before 2021, with at least five late."
      />
      <ChartCard
        height={320} title="Before 2021 almost no answer was late" view={v.lateByMonth(data)}
        why={`${usual.k} of ${num(usual.n)} answers. From June 2021 to May 2023 it was ${num(total.k)} of ${num(total.n)}; at the old level it would have been about ${total.at_usual}.`}
        how="By the month the bank received the complaint, May 2017 to May 2023."
      />
      <ChartCard
        height={320} title="Credit reports and debt collection were hit hardest in 2021" view={v.lateByProduct(data)}
        why={`About one answer in three was late there, and ${first('Mortgage').pct}% for mortgages. In 2023 bank accounts had the largest share. The records do not say what went wrong.`}
        how="Late answers in the two waves. The table has 95% intervals."
      />
    </div>
  );
}

export function MoneyTab({ data }: Props) {
  const { low_before, low_after, low_fees, all } = data.volume.relief;
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <ChartCard
        height={400} title="Half of the complaints about fees end with money back" view={v.moneyBack(data)}
        why={`Over all complaints it is ${all.pct}%. When half of those who complain are repaid, others who paid the same fee may deserve it too.`}
        how="Answered complaints up to May 2023. The ten highest subjects with at least 1,000 answers; the table has all of them."
      />
      <ChartCard
        height={400} title="Customers short of funds get money back less often than before" view={v.lowFunds(data)}
        why={`${low_before.pct}% in 2017–18 and ${low_after.pct}% since 2021. ${Math.round(low_fees.pct)}% of these complaints are about overdraft or insufficient-funds fees. Fewer wrong fees and more refusals would both look like this.`}
        how="Dots: share closed with money back. Lines: 95% intervals. 2017 starts in May, 2023 ends in May."
      />
    </div>
  );
}

export function PeaksTab({ data }: Props) {
  const { benefit, order, total } = data.volume;
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <ChartCard
        height={300} title="Benefit cards flooded in during the pandemic" view={v.benefitCards(data)}
        why={`${benefit.before_per_month} complaints a month before March 2020, ${Math.round(benefit.peak_per_month)} from October 2020 to March 2021. ${benefit.california.pct}% of those came from California; of the bank’s other complaints it was ${benefit.california_other.pct}%.`}
        how="Complaints about government benefit cards by month, July 2019 to July 2023. States paid unemployment money on them."
      />
      <ChartCard
        height={300} title="A regulator’s order brought five times the usual complaints in a day" view={v.afterOrder(data)}
        why={`On 11 July 2023 the regulator announced an order against Bank of America over fees, card rewards and accounts opened without consent. The next day had ${order.peak} complaints instead of ${order.usual}; three weeks had about ${order.extra} extra.`}
        how="Complaints a day, 13 June to 31 July 2023."
      />
      <ChartCard
        className="lg:col-span-2" height={380} title="Bank accounts and accounts opened in someone’s name grew most" view={v.growth(data)}
        why={`All complaints together went from ${num(total['2018'])} in 2018 to ${num(total['2022'])} in 2022. Only mortgages went down.`}
        how="Complaints in 2022 less complaints in 2018. Each counts once. “In their name” is accounts and cards opened by someone else, taken out of bank accounts and cards; benefit cards are taken out of cards."
      />
    </div>
  );
}

export function MethodTab({ data }: Props) {
  const { company_count, per_company, tests } = data.source;
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <ChartCard
        height={340} title={`The ${num(company_count)} companies are labels handed out by lottery`} view={v.lottery(data)}
        why={`Each has ${per_company[0]} to ${per_company[1]} complaints, whatever its size. In real life a few big banks would have most of them. So this dashboard ranks no companies.`}
        how="How many companies have that many complaints, and how many would if every complaint drew a company at random."
      />
      <ChartCard
        height={340} title="The invented columns go together with nothing" view={v.links(data)}
        why={`Real columns do: the kind of product and the bank’s answer score ${Math.round(tests.find((t) => t.name === 'Product, answer')!.ratio)}, where 1 means no link. The company and the response days are not used here.`}
        how="Chi-square divided by its degrees of freedom. About 1 means no link."
      />
      <Notes title="How the numbers are measured" items={data.method} />
      <Notes title="What the data cannot show" items={data.caveats} />
    </div>
  );
}
