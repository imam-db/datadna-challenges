import { ChartCard, Panel } from '../components/ChartCard';
import { KpiTile } from '../components/KpiTile';
import { TabShell } from '../components/TabShell';
import { Inline } from '../components/Inline';
import { useData, useFilters } from '../store';
import { activeDimensions, applyFilters } from '../lib/filters';
import { buildScorecard, type Status } from '../lib/health';
import { selectionFrom } from '../lib/cubes';
import { kpis, mrrRows, scorecardValues } from '../lib/views';
import { monthLabel, rangeLabel } from '../lib/periods';
import { COLORS } from '../charts/echarts';
import { GRID, fmtCurrency0, yearTick } from '../charts/common';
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
  const period = rangeLabel(state.dateRange, mrr[0]?.year_month, k?.endMonth);
  // MRR at each month end, following the filters: the sparkline on the MRR tile.
  const mrrSpark = { values: mrr.map((r) => Number(r.cumulative_mrr)), labels: mrr.map((r) => monthLabel(String(r.year_month))), unit: '', digits: 0 };

  return (
    <TabShell tab="executive">
      {!k && activeDimensions(state).length > 0 && (
        <p role="status" className="mb-3 rounded-md border border-warn/40 bg-warn/10 px-3 py-1.5 text-xs text-warn">
          Filters are on; the numbers below cover the full dataset.
        </p>
      )}
      {k ? (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
          <KpiTile label={state.dateRange ? 'MRR' : 'Current MRR'} value={k.mrr} format="currency0" caption={`per month, ${monthLabel(k.endMonth)}`} compare={base?.mrr} spark={mrrSpark} />
          <KpiTile label="Revenue per user" value={k.revenuePerUser ?? undefined} format="currency" caption={`session revenue, ${period}`} compare={base?.revenuePerUser ?? undefined} />
          <KpiTile label="Listening hours" value={k.hours} format="integer" caption={period} compare={base?.hours} />
          <KpiTile label="Skip rate" value={k.skipPct ?? undefined} format="percent100" caption="of sessions" compare={base?.skipPct ?? undefined} />
          {/* The fraud numbers count flagged users, also when they are excluded from the other numbers. */}
          <KpiTile label="Fraud-flagged users" value={flaggedPct(k)} format="percent100" tone="bad" caption={`${k.flaggedUsers} of ${k.allUsers} users`} compare={flaggedPct(base)} />
          <KpiTile label="MRR from flagged users" value={k.flaggedMrr} format="currency0" tone="bad" caption={k.allMrr ? `${((k.flaggedMrr / k.allMrr) * 100).toFixed(1)}% of MRR, ${monthLabel(k.endMonth)}` : undefined} compare={base?.flaggedMrr} />
        </div>
      ) : (
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <KpiTile label="Current MRR" value={h?.latest_total_mrr_usd} format="currency0" caption="per month, Dec 2024" spark={mrrSpark} />
        <KpiTile label="Revenue per user" value={h?.arpu_session_revenue_usd} format="currency" caption="session revenue, 2021–2024" />
        <KpiTile label="Listening hours" value={h?.total_listening_hours} format="integer" caption="2021–2024" />
        <KpiTile label="Skip rate" value={h?.skip_rate_pct} format="percent100" caption="of all sessions" />
        {/* fraud_impact always covers all users, also when fraud-flagged users are excluded from the other numbers. */}
        <KpiTile label="Fraud-flagged users" value={f?.fraud_rate_pct ?? h?.fraud_pct} format="percent100" tone="bad" caption={f ? `${f.fraud_users} of ${f.total_users} users` : h ? `${h.fraud_flagged_users} of ${h.total_users} users` : undefined} />
        <KpiTile label="MRR from flagged users" value={f?.fraud_current_mrr} format="currency0" tone="bad" caption={f ? `${f.fraud_mrr_pct}% of current MRR` : undefined} />
      </div>
      )}

      <div className="mt-3 grid gap-3 xl:grid-cols-[2fr_1fr]">
        <ChartCard
          title="MRR rose every month for four years" headline
          why="Subscription revenue per month. It rose every month for four years, but half of today's MRR comes from fraud-flagged users."
          raw={data.mrr_decomposition}
          rows={mrr}
          supports={k ? ['country', 'tier', 'dateRange'] : ['dateRange']}
          height={330}
          build={() => ({
            grid: { ...GRID, top: 12 },
            tooltip: { trigger: 'axis', valueFormatter: (v: number) => formatCurrency(v, { precision: 0 }) },
            xAxis: { type: 'category', data: mrr.map((r) => r.year_month), axisLabel: { formatter: yearTick, interval: 0 } },
            yAxis: { type: 'value', axisLabel: { formatter: fmtCurrency0 } },
            series: [{
              name: 'MRR', type: 'line', showSymbol: false, smooth: true, data: mrr.map((r) => r.cumulative_mrr),
              lineStyle: { color: COLORS.accent, width: 2 },
              areaStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: 'rgba(57,255,143,0.28)' }, { offset: 1, color: 'rgba(57,255,143,0)' }] } },
            }],
          })}
        />
        <Panel title="Health scorecard" supports={k ? ['country', 'tier', 'dateRange'] : undefined} why="Five measures, each rated against the thresholds under its name; between the two is Watch. The fraud and retention thresholds come from the challenge brief; the other three were set for this dashboard.">
          <ul className="divide-y divide-line">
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
      </div>

      {n && (
        <>
          <div className="mt-3 grid gap-3 lg:grid-cols-2">
            <Panel title={short ? 'In short' : 'Top 3 findings'}>
              <Numbered items={short ? n.short_findings : n.top_3_findings} />
            </Panel>
            <Panel title={short ? 'Recommendations in short' : 'Top 3 recommendations'}>
              <Numbered items={short ? n.short_recommendations : n.top_3_recommendations} />
            </Panel>
          </div>
          {short && (
            <details className="mt-3 rounded-xl border border-line bg-surface p-4">
              <summary className="cursor-pointer text-sm font-medium text-body">Findings and recommendations in full</summary>
              <div className="mt-3 grid gap-3 lg:grid-cols-2">
                <section><h3 className="mb-2 text-sm font-medium text-body">Top 3 findings</h3><Numbered items={n.top_3_findings} /></section>
                <section><h3 className="mb-2 text-sm font-medium text-body">Top 3 recommendations</h3><Numbered items={n.top_3_recommendations} /></section>
              </div>
            </details>
          )}
        </>
      )}
    </TabShell>
  );
}
