import { useId } from 'react';
import { ChartCard, DataTable, Kpi, StoreLink, TONE_CLASS, type Tone } from '../components/Card';
import { MoreDetail } from '../components/MoreDetail';
import { ciRange } from '../lib/panels';
import { siteRange, siteResult, type Site } from '../lib/site';
import { mainPart, rank, versus } from '../lib/store';
import type { DashboardData, Item } from '../lib/types';
import * as v from '../lib/views';

type Props = { data: DashboardData };
const gbp = v.gbp;
const fmtPct = (x: number, d = 1) => `${x < 0 ? '−' : ''}${Math.abs(x).toFixed(d)}%`;
const drop = (ratio: number, d = 1) => fmtPct((1 - ratio) * 100, d);
const million = (x: number, d = 1) => `£${(x / 1e6).toFixed(d)} million`;
const monthName = (m: string) => new Date(`${m}-01T00:00:00Z`).toLocaleString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });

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

/** The recommendation the summary leads with, then the three that carry money, each with what it is worth and where it comes from. */
function Decision({ data }: Props) {
  const [decision, review, loyalty, weekend, plan] = data.recommendations_short;
  const { actions } = data.stores;
  const { hours } = data.calendar;
  const k = (x: number) => gbp(nearest(x, 1000));
  const range = (ci: [number, number]) => `95% CI ${k(ci[0])} to ${k(ci[1])}`;
  const rows = [
    { item: review, value: k(actions.review_year), unit: `a year, if their rent and staffing came down to the average store's (${range(actions.review_ci)})`, href: '#stores', link: 'See the stores' },
    { item: weekend, value: k(hours.saving_half_year), unit: `a year, if wages follow hours (${range(hours.saving_half_ci)})`, href: '#calendar', link: 'See the days' },
    { item: loyalty, value: k(data.loyalty.programme.cost / 2), unit: 'a year in rewards, at stake until a test settles it; not a saving', href: '#loyalty', link: 'See the evidence' },
  ];
  const linkClass = 'text-sm text-accent underline decoration-line underline-offset-4 hover:decoration-accent';
  return (
    <section className="rounded-xl border border-line bg-surface" aria-labelledby="decision">
      <div className="grid gap-x-10 gap-y-5 p-5 md:p-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:items-end">
        <div>
          <h3 id="decision" className="max-w-3xl font-heading text-2xl leading-tight text-body md:text-4xl">{decision.title.replace(/\.$/, '')}</h3>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted">{decision.text}</p>
        </div>
        <div>
          <p className="font-heading text-3xl leading-tight text-body">{k(actions.site_year)}</p>
          <p className="mt-1 text-xs leading-relaxed text-muted">more a year from one site at that limit than from one with London's typical costs, at average sales</p>
          <a className={`mt-2 inline-block py-1 ${linkClass}`} href="#sites">Try a site</a>
        </div>
      </div>
      <h3 className="border-t border-line px-5 pt-5 text-sm font-medium text-body md:px-6">In the stores open today</h3>
      <ul className="grid gap-x-8 gap-y-6 px-5 pb-5 pt-3 md:grid-cols-3 md:px-6">
        {rows.map(({ item, value, unit, href, link }) => (
          <li key={item.title} className="flex flex-col">
            <h4 className="text-sm font-medium text-body">{item.title.replace(/\.$/, '')}</h4>
            <p className="mt-1 font-heading text-3xl leading-tight text-body">{value}</p>
            <p className="text-xs leading-relaxed text-muted">{unit}</p>
            <p className="mt-2 text-[13px] leading-relaxed text-muted">{item.text}</p>
            <a className={`mt-auto self-start pb-1 pt-2 ${linkClass}`} href={href}>{link}</a>
          </li>
        ))}
      </ul>
      <p className="border-t border-line px-5 py-3 text-xs leading-relaxed text-muted md:px-6">The first two overlap, so do not add them. <strong className="font-medium text-body">{plan.title}</strong> {plan.text}</p>
    </section>
  );
}

export function SummaryTab({ data }: Props) {
  const { estate, london_rest: lr, drivers } = data.stores;
  const we = data.calendar.weekend;
  const months = data.calendar.months;
  return (
    <div className="space-y-4">
      <Decision data={data} />
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Kpi label="Net profit margin" value={fmtPct(estate.margin)} caption={`95% CI ${ciRange(estate.ci, 1)}%; ${million(estate.profit_total)} on ${million(estate.revenue_total)} of sales`}
          spark={{ values: months.map((m) => (m.profit / m.revenue) * 100), labels: months.map((m) => m.month), unit: '%' }} />
        <Kpi label="Margin, London" value={fmtPct(lr.london.margin)} caption={`${fmtPct(lr.rest.margin)} in the other ${lr.rest.stores} stores, on the same sales`} tone="bad" />
        <Kpi label="Rent and staffing" value={`${drivers.fixed_r2}%`} caption="of the differences in profit between stores: costlier ones do not sell more" />
        <Kpi label="Weekend sales" value={`−${drop(we.ratio)}`} caption={`against weekdays (95% CI ${drop(we.ratio_ci[1])} to ${drop(we.ratio_ci[0])} less), with the same staff hours`} tone="warn"
          spark={{ values: data.calendar.week.map((d) => d.revenue), labels: data.calendar.week.map((d) => d.day), unit: ' GBP', digits: 0 }} />
      </div>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <ChartCard
          title="Stores sell the same; rent and staffing decide what is left"
          why={`Stores in four groups of 15, from the lowest to the highest rent plus staffing. The margin falls from ${fmtPct(data.stores.quarters[0].margin)} to ${fmtPct(data.stores.quarters[3].margin)}.`}
          how="Average per store and month, 2023 to 2024. Net profit is sales less cost of goods, rent, staffing and loyalty rewards."
          view={v.costGroups(data)} height={360}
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

export function StoresTab({ data }: Props) {
  const s = data.stores;
  const [hs, hub] = s.by_format;
  const top = s.regions[0];
  const c = s.year_change;
  const losing = s.status_months.filter((x) => x.status.startsWith('Loss') || x.status.startsWith('Structural')).reduce((a, x) => a + x.months, 0);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 xl:grid-cols-2">
        <ChartCard
          title={`Three stores cannot be told apart from making nothing: ${s.review.slice(0, -1).join(', ')} and ${s.review[s.review.length - 1]}`}
          why={<>Their 95% intervals include zero. See why: {s.review.map((name, i) => <span key={name}>{i > 0 && ', '}<StoreLink store={name} /></span>)}. {s.review[2]} is marked temporarily closed, although it records sales in every month.</>}
          how="Average net profit a month over 24 months, with its 95% interval."
          view={v.storeProfits(data)} height={1090} className="xl:row-span-3"
        />
        <ChartCard
          title={`Rent and staffing explain ${s.drivers.fixed_r2}% of the differences in profit`}
          why={`Each extra £1 a month goes with £${Math.abs(s.drivers.fixed_slope).toFixed(2)} less profit (95% CI £${Math.abs(s.drivers.fixed_slope_ci[1]).toFixed(2)} to £${Math.abs(s.drivers.fixed_slope_ci[0]).toFixed(2)}). Costs are part of profit, so some link is certain; the finding is that costlier stores do not sell more to make up for it. Red: the three stores to review.`}
          how="One dot a store; averages over 24 months."
          view={v.costProfit(data)}
        />
        <ChartCard
          title="A store with strong sales in 2023 was no stronger in 2024"
          why={`The correlation between the two years is ${s.spread.revenue.repeat_r.toFixed(2)}. Profit does repeat (${s.spread.profit.repeat_r.toFixed(2)}), because costs do.`}
          how="One dot a store; average monthly sales. Dashed: the same in both years. Axes start at £40,000."
          view={v.salesRepeat(data)}
        />
        <ChartCard
          title={`London makes ${fmtPct(s.london_rest.london.margin)}; the other regions mostly overlap`}
          why={`${v.label(top.region)} is highest at ${fmtPct(top.margin)}, but with ${top.stores} stores. London pays ${gbp(s.london_rest.london.rent)} in rent against ${gbp(s.london_rest.rest.rent)} elsewhere.`}
          how="Total profit ÷ total sales, with 95% intervals resampling stores. Number of stores in brackets."
          view={v.regionMargins(data)} height={320}
        />
      </div>
      <section className="rounded-xl border border-line bg-surface p-4" aria-labelledby="formats">
        <h3 id="formats" className="mb-1 text-sm font-medium text-body">Two hubs in one town cannot describe a format</h3>
        <p className="mb-3 text-xs text-muted">
          The brief asks for three formats. The data has {hs.stores} High Street stores, {hub.stores} Transport Hub stores, both in Luton, and no Retail Park stores.
        </p>
        <DataTable
          caption="Store formats"
          columns={['Format', 'Stores', 'Margin %', 'Sales a month (£)', 'Rent (£)', 'Staffing (£)', 'Net profit (£)', 'Sales per sq ft (£)', 'Visitors a day']}
          rows={s.by_format.map((f) => [v.label(f.format), f.stores, f.margin, f.revenue, f.rent, f.staffing, f.profit, f.sqft, f.footfall])}
        />
      </section>
      <MoreDetail count={3}>
        <div className="grid gap-4 xl:grid-cols-2">
          <ChartCard
            title="Higher rent does not buy more sales"
            why={`Rent and sales are barely related (r = ${s.drivers.rent_revenue_r.toFixed(2)}, 95% CI ${ciRange(s.drivers.rent_revenue_r_ci)}).`}
            how="One dot a store. Blue: London. The sales axis starts at £40,000."
            view={v.rentSales(data)}
          />
          <ChartCard
            title={`Only ${c.clear.join(' and ')} clearly changed between the years`}
            why={`Among 60 stores about ${c.expected_by_chance} would look clear by chance alone.`}
            how="Average monthly net profit in 2024 less 2023, with 95% intervals; the five largest falls and rises. The table has every store."
            view={v.yearChange(data)}
          />
          <ChartCard
            title={`${fmtPct((losing / s.labels.rows) * 100, 0)} of store-months lose more than 2% of sales`}
            why={`By the data dictionary's own thresholds. The status label in the data disagrees with them in ${s.labels.differ} of ${s.labels.rows.toLocaleString('en-GB')} rows.`}
            how="Highly profitable: margin above 20%. Profitable: 8 to 20%. Break-even: −2 to 8%. Loss-making: −15 to −2%. Structural loss: below −15%."
            view={v.statusMonths(data)} className="xl:col-span-2"
          />
        </div>
      </MoreDetail>
    </div>
  );
}

const DRIVER = { left: 'sales', rent: 'rent', staffing: 'staffing' } as const;

export function StoreTab({ data, store }: Props & { store: string }) {
  const { stores, estate, review, site, spread } = data.stores;
  const s = stores.find((x) => x.store === store) ?? stores.find((x) => x.store === review[0])!;
  const choose = (name: string) => {
    window.location.hash = `store/${encodeURIComponent(name)}`;
  };
  const regions = [...new Set(stores.map((x) => x.region))].sort();
  const state = versus(data, s);
  const gap = s.profit - estate.profit;
  const driver = DRIVER[mainPart(data, s).key];
  const over = s.rent + s.staffing - site.ceiling_20;
  const changed = data.stores.year_change.clear.includes(s.store);
  const quarter = nearest((1.96 * site.profit_sd) / Math.sqrt(3), 1000);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-xs text-muted">
          Store
          <select value={s.store} onChange={(e) => choose(e.target.value)} className="rounded border border-line bg-surface px-2 py-1.5 text-sm text-body">
            {regions.map((region) => (
              <optgroup key={region} label={v.label(region)}>
                {stores.filter((x) => x.region === region).sort((a, b) => a.store.localeCompare(b.store)).map((x) => <option key={x.store} value={x.store}>{x.store}</option>)}
              </optgroup>
            ))}
          </select>
        </label>
        <div className="flex flex-wrap items-center gap-2 pb-0.5 text-xs text-muted">
          To review first:
          {review.map((name) => (
            <button key={name} type="button" aria-pressed={name === s.store} onClick={() => choose(name)} className={`rounded border px-2 py-1 hover:border-accent hover:text-accent ${name === s.store ? 'border-accent text-accent' : 'border-line'}`}>{name}</button>
          ))}
        </div>
        <p className="pb-1.5 text-xs text-muted">{v.label(s.region)} · {v.label(s.format)} · {v.label(s.state)}</p>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Kpi label="Net profit a month" value={gbp(s.profit)} caption={`95% CI ${gbp(s.ci[0])} to ${gbp(s.ci[1])}; average store ${gbp(estate.profit)}`} tone={({ above: 'good', below: 'bad', unclear: 'neutral' } as const)[state]} />
        <Kpi label="Net profit margin" value={fmtPct(s.margin)} caption={`all stores ${fmtPct(estate.margin)}`} />
        <Kpi label="Months with a loss" value={`${s.loss_months} of 24`} caption={`the average store has ${((estate.loss_months_pct / 100) * 24).toFixed(1)}`} />
        <Kpi label="Rent a month" value={gbp(s.rent)} caption={`${rank(data, s, 'rent')}; average ${gbp(estate.rent)}`} />
        <Kpi label="Staffing a month" value={gbp(s.staffing)} caption={`${rank(data, s, 'staffing')}; average ${gbp(estate.staffing)}`} />
        <Kpi label="Sales a month" value={gbp(s.revenue)} caption={`average ${gbp(estate.revenue)}; differences are chance (2023 to 2024: r = ${spread.revenue.repeat_r.toFixed(2)})`} />
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <ChartCard
          title={state === 'unclear' ? `${s.store} is not clearly different from the average store` : `${s.store} earns ${gbp(Math.abs(gap))} a month ${gap < 0 ? 'less' : 'more'} than the average store, mostly from ${driver}`}
          why={`Rent and staffing take ${gbp(s.rent + s.staffing)} a month, ${gbp(Math.abs(over))} ${over > 0 ? 'above' : 'below'} the ${gbp(site.ceiling_20)} that leaves a 20% margin at average sales.${driver === 'sales' && state !== 'unclear' ? ' The sales part may not last: no store reliably sells more than another.' : ''}`}
          how="What each part adds to monthly profit against the average store; the first three add up to the last. Sales: after cost of goods and rewards."
          view={v.storeParts(data, s)} height={300}
        />
        <ChartCard
          title={changed ? `${s.store} earned ${gbp(Math.abs(s.change))} a month ${s.change < 0 ? 'less' : 'more'} in 2024 than in 2023` : `No clear change at ${s.store} between 2023 and 2024`}
          why={`2024 less 2023: ${gbp(s.change)} a month (95% CI ${gbp(s.change_ci[0])} to ${gbp(s.change_ci[1])}). ${changed ? `Among 60 stores about ${data.stores.year_change.expected_by_chance} would look this clear by chance. ` : ''}Chance alone moves a single quarter by up to ${gbp(quarter)} a month either way.`}
          how="Average net profit a month in each quarter. Dashed: all 60 stores."
          view={v.storeQuarters(data, s)} height={300}
        />
      </div>
    </div>
  );
}

export function LoyaltyTab({ data }: Props) {
  const l = data.loyalty;
  const p = l.programme;
  const link = l.links.revenue;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Kpi label="Cost of rewards" value={million(p.cost, 2)} caption={`two years; ${fmtPct(p.cost_pct_revenue)} of sales, ${fmtPct(p.cost_pct_profit)} of net profit`} />
        <Kpi label="Members' share of sales" value={fmtPct(p.member_share)} caption="the same as their share of customers" />
        <Kpi label="Extra spending needed" value={fmtPct(p.break_even_member_pct)} caption={`of members' spending, ${million(p.break_even_sales)}, for the rewards to pay for themselves`} tone="warn" />
        <Kpi label="Basket, 10 points more adoption" value={`${l.links.basket.per_10pt < 0 ? '−' : '+'}£${Math.abs(l.links.basket.per_10pt).toFixed(3)}`} caption={`95% CI ${ciRange(l.links.basket.ci, 3)}, on an average of ${gbp(l.basket, 2)}`} />
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <ChartCard
          title="Stores with more loyalty members do not sell more"
          why={`Adoption runs from ${l.points[0].adoption.toFixed(0)}% to ${l.points[l.points.length - 1].adoption.toFixed(0)}% of customers; the line through the stores is flat.`}
          how="One dot a store; average monthly sales. The sales axis starts at £40,000."
          view={v.adoptionSales(data)}
        />
        <ChartCard
          title="The extra sales seen fall short of what would pay for the rewards"
          why={`Even the top of the interval (${gbp(link.ci[1])}) is below the ${gbp(p.need_per_10pt)} needed. Stores were compared, not customers, so a test is still the way to settle it.`}
          how={`Needed: cost of rewards ÷ ${fmtPct(p.gross_margin)} gross margin, if extra sales grow in step with adoption. Whisker: 95% interval.`}
          view={v.seenNeeded(data)}
        />
        <ChartCard
          title="Low, middle or high adoption: sales are the same"
          why={`Baskets too: ${l.groups.map((g) => gbp(g.basket, 2)).join(', ')}.`}
          how="Three groups of 20 stores by adoption; average monthly sales with 95% intervals."
          view={v.adoptionGroups(data)} className="xl:col-span-2"
        />
      </div>
      <MoreDetail count={2}>
        <div className="grid gap-4 xl:grid-cols-2">
          <ChartCard
            title="Members' share of sales simply equals adoption"
            why="On the diagonal, members spend exactly as much as their number suggests. A programme that raised spending would lift stores above it."
            how="One dot a store, 24 months together."
            view={v.memberShare(data)}
          />
          <ChartCard
            title="Adoption differs between stores more than between regions"
            why={`Within most regions the lowest and highest store are far apart. The two hubs average ${fmtPct(l.by_format[1].adoption, 0)}, High Street stores ${fmtPct(l.by_format[0].adoption, 0)}.`}
            how="Dot: average of the region's stores. Line: lowest to highest store, not a confidence interval."
            view={v.adoptionRegions(data)} height={320}
          />
        </div>
      </MoreDetail>
    </div>
  );
}

export function MixTab({ data }: Props) {
  const m = data.mix;
  const trend = (name: string) => m.trend.find((t) => t.stream === name)!;
  const food = trend('Food');
  const [first] = m.categories;
  const beans = m.categories.find((c) => c.category === 'Retail Beans')!;
  return (
    <div className="space-y-4">
      <div className="grid gap-4 xl:grid-cols-2">
        <ChartCard
          title="What customers buy has not shifted in two years"
          why={`Espresso drinks bring ${fmtPct(m.total.espresso)} of sales, food ${fmtPct(m.total.food)}, filter coffee ${fmtPct(m.total.filter)} and retail beans ${fmtPct(m.total.beans)}.`}
          how="Share of daily sales by quarter, all recorded store-days."
          view={v.mixQuarters(data)} height={300}
        />
        <ChartCard
          title="Neither food nor retail beans is clearly growing"
          why={`Food went from ${fmtPct(food.y2023)} to ${fmtPct(food.y2024)} and beans from ${fmtPct(trend('Retail beans').y2023)} to ${fmtPct(trend('Retail beans').y2024)}. Every interval includes zero.`}
          how="Slope of the monthly share over 24 months, in points a year, with 95% intervals."
          view={v.mixTrend(data)} height={300}
        />
        <ChartCard
          title={`${first.category} has the best margin; a bag of beans earns the most per sale`}
          why={`${first.category} keeps ${fmtPct(first.margin)} of its price, retail beans ${fmtPct(beans.margin)}. But one bag earns ${gbp(beans.profit_unit, 2)}, a filter coffee ${gbp(first.profit_unit, 2)}.`}
          how="Catalogue prices and costs, average of the products in each category. How many of each were sold is not recorded."
          view={v.categoryMargins(data)} height={320} className="xl:col-span-2"
        />
      </div>
      <section className="rounded-xl border border-line bg-surface p-4" aria-labelledby="mix-format">
        <h3 id="mix-format" className="mb-1 text-sm font-medium text-body">Both formats sell nearly the same mix</h3>
        <p className="mb-3 text-xs text-muted">Share of sales in percent. The hub row rests on two stores.</p>
        <DataTable
          caption="Revenue mix by format" columns={['Format', 'Espresso drinks', 'Food', 'Filter coffee', 'Retail beans', 'Daily rows']}
          rows={m.by_format.map((f) => [v.label(f.format), f.espresso, f.food, f.filter, f.beans, f.rows])}
        />
      </section>
    </div>
  );
}

export function CalendarTab({ data }: Props) {
  const c = data.calendar;
  const { weekday, weekend } = c.weekend;
  const [hs, hub] = c.bank;
  const s = c.season;
  return (
    <div className="space-y-4">
      <div className="grid gap-4 xl:grid-cols-2">
        <ChartCard
          title={`Weekends sell ${drop(c.weekend.ratio, 0)} less with the same staff`}
          why={`Staff hours are ${weekday.hours.toFixed(1)} on a weekday and ${weekend.hours.toFixed(1)} at the weekend, so sales per staff hour drop from ${gbp(weekday.per_hour, 1)} to ${gbp(weekend.per_hour, 1)}. Matching weekdays would take about ${c.hours.weekend_hours_at_weekday_rate.toFixed(0)} hours.`}
          how="Average of the recorded store-days, without bank holidays."
          view={v.weekdays(data)} height={340}
        />
        <ChartCard
          title={`Bank holidays cost High Street stores ${drop(hs.ratio, 0)} of a day's sales`}
          why={`${gbp(hs.revenue)} against ${gbp(hs.usual)} on the same weekday, with ${hs.hours.toFixed(0)} staff hours. The hubs fall by a similar amount, but on only ${hub.rows} recorded days.`}
          how="Sales on a bank holiday against the same day of the week and format without one, with 95% intervals. England and Wales calendar."
          view={v.bankHolidays(data)} height={340}
        />
        <ChartCard
          title="No month stands out from chance"
          why={`${monthName(s.worst)} was the worst month and ${monthName(s.best)} the best: the same month, a year apart.`}
          how="Net profit of all 60 stores. Band: where 95% of months would fall if every month were alike. The axis starts at £400,000."
          view={v.monthlyProfit(data)} height={300} className="xl:col-span-2"
        />
      </div>
      <MoreDetail count={2}>
        <div className="grid gap-4 xl:grid-cols-2">
          <ChartCard
            title="Good months of 2023 were not good months of 2024"
            why={`A season would make the two lines rise and fall together; their correlation is ${s.repeat_r_profit.toFixed(2).replace('-', '−')}.`}
            how="Net profit of all 60 stores by calendar month. The axis starts at £400,000."
            view={v.yearsByMonth(data)}
          />
          <ChartCard
            title="School holidays and Christmas sell like any other day"
            why="Only bank holidays are different."
            how="Average sales a day by the type of day in the trading calendar, with 95% intervals. Weekends are included in each type."
            view={v.dayTypes(data)}
          />
        </div>
      </MoreDetail>
    </div>
  );
}

function Slider({ label, value, min, max, step, onChange }: { label: string; value: number; min: number; max: number; step: number; onChange: (x: number) => void }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="flex justify-between gap-3 text-xs text-muted">
        <span>{label}</span>
        <span className="font-mono text-body">{gbp(value)}</span>
      </label>
      <input id={id} type="range" min={min} max={max} step={step} value={value} aria-valuetext={gbp(value)} onChange={(e) => onChange(Number(e.target.value))} className="mt-1 w-full accent-[#39ff8f]" />
    </div>
  );
}

const nearest = (x: number, step: number) => Math.round(x / step) * step;

/** `chosen` lives in the app, so it is still there after a look at a store on the map. */
export function SitesTab({ data, chosen, onChoose }: Props & { chosen: Site | null; onChoose: (site: Site) => void }) {
  const { site: base, estate, london_rest: lr } = data.stores;
  const start: Site = { revenue: nearest(base.revenue, 500), rent: nearest(estate.rent, 100), staffing: nearest(estate.staffing, 100) };
  const site = chosen ?? start;
  const set = (key: keyof Site) => (x: number) => onChoose({ ...site, [key]: x });
  const r = siteResult(site, base.left_pct);
  const range = siteRange(r.profit, base.profit_sd);
  const tone: Tone = r.margin >= 20 ? 'good' : r.margin >= 0 ? 'neutral' : 'bad';
  const presets: [string, Site][] = [
    ['Average store', start],
    ['Typical London costs', { ...start, rent: nearest(lr.london.rent, 100), staffing: nearest(lr.london.staffing, 100) }],
    ['Lowest-cost quarter', { ...start, rent: nearest(data.stores.quarters[0].rent, 100), staffing: nearest(data.stores.quarters[0].staffing, 100) }],
  ];
  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <section className="space-y-4 rounded-xl border border-line bg-surface p-4" aria-labelledby="calculator">
        <div>
          <h3 id="calculator" className="text-sm font-medium text-body">What would a new site earn?</h3>
          <p className="mt-1 text-xs leading-relaxed text-muted">Starts at the average store. Leave sales alone unless you have evidence: no store here reliably sells more than another.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {presets.map(([name, s]) => (
            <button key={name} type="button" onClick={() => onChoose(s)} className="rounded border border-line px-2 py-1 text-xs text-muted hover:border-accent hover:text-accent">{name}</button>
          ))}
        </div>
        <Slider label="Rent a month" value={site.rent} min={2000} max={16000} step={100} onChange={set('rent')} />
        <Slider label="Staffing a month" value={site.staffing} min={8000} max={32000} step={100} onChange={set('staffing')} />
        <Slider label="Sales a month" value={site.revenue} min={45000} max={80000} step={500} onChange={set('revenue')} />
        <dl className="grid grid-cols-2 gap-3" aria-live="polite">
          {([
            ['Net profit a month', gbp(r.profit), TONE_CLASS[tone]],
            ['Margin', fmtPct(r.margin), TONE_CLASS[tone]],
            ['Likely monthly average over a year', `${gbp(nearest(range.low, 100))} to ${gbp(nearest(range.high, 100))}`, range.low < 0 ? 'text-warn' : 'text-body'],
            ['Months with a loss, in a year', `about ${Math.round(range.lossMonths)} of 12`, 'text-body'],
            ['Sales needed to break even', gbp(r.breakEven), 'text-body'],
            ['Highest rent for a 20% margin', r.rentFor20 > 0 ? gbp(r.rentFor20) : 'none', 'text-body'],
          ] as const).map(([name, value, cls]) => (
            <div key={name} className="flex flex-col-reverse justify-end">
              <dt className="text-xs text-muted">{name}</dt>
              <dd className={`font-heading text-2xl leading-tight ${cls}`}>{value}</dd>
            </div>
          ))}
        </dl>
        <p className="font-mono text-[11px] leading-relaxed text-muted">Profit = sales × {fmtPct(base.left_pct)} − rent − staffing. {fmtPct(base.left_pct)} is what the estate keeps of its sales after goods and loyalty rewards. Range: 95% of years, a month on average, if these three inputs are right; a store's monthly profit moves about {gbp(nearest(base.profit_sd, 100))} around its own average by chance.</p>
      </section>
      <ChartCard
        title={`${base.over_20} of 60 stores are above the ${gbp(nearest(base.ceiling_20, 1000))} line for a 20% margin`}
        why={`At average sales, rent and staffing together can take up to ${gbp(nearest(base.ceiling_20, 1000))} a month. A higher rent needs a smaller team, and the other way round. Blue: London.`}
        how="One dot a store; averages over 24 months. Green line: 20% margin. Red line: break-even. The lines move with the sales chosen in the calculator; the count is at average sales."
        view={v.siteMap(data, site)} height={420}
      />
    </div>
  );
}

export function MethodTab({ data }: Props) {
  const s = data.calendar.sample;
  return (
    <div className="space-y-4">
      <ChartCard
        title="Sales differ between stores only as much as noise would make them"
        why="If stores really sold different amounts, the blue bar would be well above the grey one, as it is for rent and staffing."
        how="Standard deviation of the 60 stores' 24-month averages, against what month-to-month variation inside stores alone would give."
        view={v.spreadNoise(data)} height={300}
      />
      <section className="rounded-xl border border-line bg-surface p-4" aria-labelledby="rows">
        <h3 id="rows" className="mb-1 text-sm font-medium text-body">The rows behind the numbers</h3>
        <p className="mb-3 text-xs text-muted">Profit, rent, staffing and loyalty come from the monthly table. Days, staff hours and the revenue mix come from the daily sample.</p>
        <DataTable
          caption="Rows in each table" columns={['Table', 'Rows', 'What it covers']}
          rows={[
            ['Monthly profit and loss', data.stores.labels.rows, 'Every store in every month, 60 × 24'],
            ['Daily sales', s.rows, `${s.store_days.toLocaleString('en-GB')} of ${s.possible.toLocaleString('en-GB')} store-days; ${s.repeats.toLocaleString('en-GB')} rows repeat one with other figures`],
          ]}
        />
      </section>
      <div className="grid gap-4 xl:grid-cols-2">
        <List title="How the numbers are measured" items={data.method} />
        <List title="What the data cannot show" items={data.caveats} />
      </div>
    </div>
  );
}
