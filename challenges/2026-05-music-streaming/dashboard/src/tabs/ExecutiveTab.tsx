import { ChartCard, Panel } from '../components/ChartCard';
import { Decision } from '../components/Decision';
import { KpiTile } from '../components/KpiTile';
import { TabShell } from '../components/TabShell';
import { Inline } from '../components/Inline';
import { useData, useFilters } from '../store';
import { activeDimensions, applyFilters } from '../lib/filters';
import { buildScorecard, type Status } from '../lib/health';
import { selectionFrom, type Selection } from '../lib/cubes';
import { kpis, mrrRows, scorecardValues } from '../lib/views';
import { monthLabel, rangeLabel } from '../lib/periods';
import { fraudLever, retentionLever, upgradeLever } from '../lib/opportunities';
import type { DashboardData, Narratives } from '../lib/types';
import { GRID, SUBJECT, fmtCurrency0, yearTick } from '../charts/common';
import { formatCurrency } from '../lib/formatters';

const STATUS_STYLE: Record<Status, { dot: string; text: string }> = {
  green: { dot: 'bg-accent', text: 'Healthy' },
  amber: { dot: 'bg-warn', text: 'Watch' },
  red: { dot: 'bg-bad', text: 'At risk' },
  unknown: { dot: 'bg-muted', text: 'No data' },
};

function Numbered({ items }: { items: { raw: string }[] }) {
  return (
    <ol className="space-y-2 text-[13px] leading-snug text-muted">
      {items.map((item, i) => (
        <li key={i} className="flex gap-3">
          <span className="font-mono text-accent">{i + 1}</span>
          <p><Inline text={item.raw} /></p>
        </li>
      ))}
    </ol>
  );
}

const usd0 = (x: number) => formatCurrency(x, { precision: 0 });
const EVERYONE: Selection = { countries: [], tiers: [], dateRange: null, population: 'all' };

/**
 * The first recommendation with the money it is about, then the next two with their rough size from the Opportunities
 * tab at its opening assumptions. The recommendations are about all users and all months, so the filters do not reach them.
 */
function Plan({ data, n, narrowed }: { data: DashboardData; n: Narratives; narrowed: boolean }) {
  const [report, retention, upgrades] = n.short_recommendations;
  const fraud = fraudLever(data, EVERYONE);
  const flagged = fraud?.flaggedMrr ?? data.fraud_impact?.fraud_current_mrr;
  const share = fraud ? (fraud.share ?? 0) * 100 : data.fraud_impact?.fraud_mrr_pct;
  const kept = retentionLever(data, EVERYONE, 25);
  const upgraded = upgradeLever(data, EVERYONE, 100);
  // Computed for all users; without flagged users the data holds another interval.
  const ci = data._population === 'genuine' ? undefined : data.cancellation_intervals?.kept_after_year_at_25pct.ci;
  const next = [
    ...(retention && kept
      ? [{
          title: retention.title, text: retention.body, value: `About ${usd0(kept.kept)}`,
          unit: `of MRR a month after a year, if the offer saves a quarter of the cancellations that do not come back${ci ? ` (95% CI ${usd0(ci[0])} to ${usd0(ci[1])})` : ''}`,
          href: '#opportunities', link: 'Change the assumption',
        }]
      : []),
    ...(upgrades && upgraded?.monthly
      ? [{
          title: upgrades.title, text: upgrades.body, value: `About ${usd0(upgraded.gain)}`,
          unit: 'of MRR a month after a year, at most: if light Free listeners upgraded as often as heavy ones',
          href: '#opportunities', link: 'Change the assumption',
        }]
      : []),
  ];
  return (
    <Decision
      first={{
        title: report.title, text: report.body, value: flagged === undefined ? '–' : usd0(flagged),
        unit: `of MRR a month comes from flagged users${share === undefined ? '' : `, ${share.toFixed(1)}% of the total`}`,
        href: '#fraud', link: 'See the flagged accounts',
      }}
      heading="Next, with a rough size"
      next={next}
    >
      {narrowed ? 'This part covers all users and all months, also with a filter on. ' : ''}
      {next.length > 0 ? 'Sizes are for comparing the actions with each other, not forecasts.' : ''}
    </Decision>
  );
}

export function ExecutiveTab() {
  const data = useData();
  const { state } = useFilters();
  const h = data.headline_numbers;
  const f = data.fraud_impact;
  const n = data._narratives;
  // One line per item when findings.md has the short lists; the full texts fold out below.
  const short = !!n && n.short_findings.length > 0 && n.short_recommendations.length > 0;
  // With filter cubes (ADR 0005) every number here follows the filters; without them, the fixed tables.
  const sel = selectionFrom(state, data);
  const k = kpis(data, sel);
  // Same users (fraud switch kept), no country, tier or month filter: the comparison line on each KPI.
  const base = k && activeDimensions(state).length > 0 ? kpis(data, { ...sel, countries: [], tiers: [], dateRange: null }) : null;
  const flaggedPct = (x: typeof k) => (x && x.allUsers ? (x.flaggedUsers / x.allUsers) * 100 : undefined);
  const mrr = mrrRows(data, sel) ?? applyFilters(data.mrr_decomposition, state, ['dateRange']);
  const scorecard = buildScorecard(data, scorecardValues(data, sel) ?? undefined);
  const narrowed = activeDimensions(state).length > 0 || data._population === 'genuine';
  const period = rangeLabel(state.dateRange, mrr[0]?.year_month, k?.endMonth);

  return (
    <TabShell tab="executive">
      {!k && activeDimensions(state).length > 0 && (
        <p role="status" className="mb-3 rounded-md border border-warn/40 bg-warn/10 px-3 py-1.5 text-xs text-warn">
          Filters are on; the numbers below cover the full dataset.
        </p>
      )}
      {n && short && <div className="mb-3"><Plan data={data} n={n} narrowed={narrowed} /></div>}
      {k ? (
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          <KpiTile label={state.dateRange ? 'MRR' : 'Current MRR'} value={k.mrr} format="currency0" caption={`per month, ${monthLabel(k.endMonth)}`} compare={base?.mrr} />
          <KpiTile label="Revenue per user" value={k.revenuePerUser ?? undefined} format="currency" caption={`session revenue, ${period}`} compare={base?.revenuePerUser ?? undefined} />
          <KpiTile label="Listening hours" value={k.hours} format="integer" caption={period} compare={base?.hours} />
          {/* The fraud number counts flagged users, also when they are excluded from the other numbers. */}
          <KpiTile label="Fraud-flagged users" value={flaggedPct(k)} format="percent100" tone="bad" caption={`${k.flaggedUsers} of ${k.allUsers} users`} compare={flaggedPct(base)} />
        </div>
      ) : (
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <KpiTile label="Current MRR" value={h?.latest_total_mrr_usd} format="currency0" caption="per month, Dec 2024" />
        <KpiTile label="Revenue per user" value={h?.arpu_session_revenue_usd} format="currency" caption="session revenue, 2021–2024" />
        <KpiTile label="Listening hours" value={h?.total_listening_hours} format="integer" caption="2021–2024" />
        {/* fraud_impact always covers all users, also when fraud-flagged users are excluded from the other numbers. */}
        <KpiTile label="Fraud-flagged users" value={f?.fraud_rate_pct ?? h?.fraud_pct} format="percent100" tone="bad" caption={f ? `${f.fraud_users} of ${f.total_users} users` : h ? `${h.fraud_flagged_users} of ${h.total_users} users` : undefined} />
      </div>
      )}

      <div className="mt-3 grid gap-3 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <ChartCard
          title="MRR rose every month for four years" headline
          why="Subscription revenue per month. Half of today's MRR comes from fraud-flagged users."
          raw={data.mrr_decomposition}
          rows={mrr}
          supports={k ? ['country', 'tier', 'dateRange'] : ['dateRange']}
          height={290}
          build={() => ({
            grid: { ...GRID, top: 12 },
            tooltip: { trigger: 'axis', valueFormatter: (v: number) => formatCurrency(v, { precision: 0 }) },
            xAxis: { type: 'category', data: mrr.map((r) => r.year_month), axisLabel: { formatter: yearTick, interval: 0 } },
            yAxis: { type: 'value', axisLabel: { formatter: fmtCurrency0 } },
            series: [{
              name: 'MRR', type: 'line', showSymbol: false, smooth: true, data: mrr.map((r) => r.cumulative_mrr),
              lineStyle: { color: SUBJECT, width: 2 }, itemStyle: { color: SUBJECT },
              areaStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: 'rgba(79,195,247,0.25)' }, { offset: 1, color: 'rgba(79,195,247,0)' }] } },
            }],
          })}
        />
        {n && (
          <Panel title={short ? 'Top findings' : 'Top 3 findings'}>
            <Numbered items={short ? n.short_findings : n.top_3_findings} />
          </Panel>
        )}
      </div>

      <Panel className="mt-3" title="Health scorecard" supports={k ? ['country', 'tier', 'dateRange'] : undefined} why="Five measures, each rated against the thresholds under its name; between the two is Watch. The fraud and retention thresholds come from the challenge brief; the other three were set for this dashboard.">
        <ul className="grid gap-x-8 gap-y-1 sm:grid-cols-2 xl:grid-cols-5">
          {scorecard.map((s) => (
            <li key={s.key} data-status={s.status} className="flex items-center gap-3 py-[7px]">
              <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${STATUS_STYLE[s.status].dot}`} aria-hidden />
              <div className="min-w-0 flex-1">
                <div className="text-sm text-body">{s.label}</div>
                <div className="text-[11px] text-muted">{s.detail}</div>
                <div className="text-[11px] text-muted">{s.thresholds}</div>
              </div>
              <div className="text-right">
                <div className="font-mono text-sm text-body">{s.value}</div>
                <div className="text-[11px] text-muted">{STATUS_STYLE[s.status].text}</div>
              </div>
            </li>
          ))}
        </ul>
      </Panel>

      {n && !short && (
        <Panel className="mt-3" title="Top 3 recommendations">
          <Numbered items={n.top_3_recommendations} />
        </Panel>
      )}
      {n && short && (
        <details className="mt-3 rounded-xl border border-line bg-surface p-4">
          <summary className="cursor-pointer text-sm font-medium text-body">Findings and recommendations in full</summary>
          <div className="mt-3 grid gap-3 lg:grid-cols-2">
            <section><h3 className="mb-2 text-sm font-medium text-body">Top 3 findings</h3><Numbered items={n.top_3_findings} /></section>
            <section><h3 className="mb-2 text-sm font-medium text-body">Top 3 recommendations</h3><Numbered items={n.top_3_recommendations} /></section>
          </div>
        </details>
      )}
    </TabShell>
  );
}
