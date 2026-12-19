import { ChartCard, Panel } from '../components/ChartCard';
import { KpiTile } from '../components/KpiTile';
import { TabShell } from '../components/TabShell';
import { Inline } from '../components/Inline';
import { useData, useFilters } from '../store';
import { applyFilters } from '../lib/filters';
import { activeDimensions } from '../lib/filters';
import { buildScorecard, type Status } from '../lib/health';
import { COLORS } from '../charts/echarts';
import { GRID, fmtCurrency0, yearTick } from '../charts/common';
import { formatCurrency } from '../lib/formatters';

const STATUS_STYLE: Record<Status, { dot: string; text: string }> = {
  green: { dot: 'bg-accent', text: 'Healthy' },
  amber: { dot: 'bg-warn', text: 'Watch' },
  red: { dot: 'bg-bad', text: 'At risk' },
  unknown: { dot: 'bg-muted', text: 'No data' },
};

export function ExecutiveTab() {
  const data = useData();
  const { state } = useFilters();
  const h = data.headline_numbers;
  const f = data.fraud_impact;
  const n = data._narratives;
  const mrr = applyFilters(data.mrr_decomposition, state, ['dateRange']);
  const scorecard = buildScorecard(data);

  return (
    <TabShell tab="executive">
      {activeDimensions(state).length > 0 && (
        <p role="status" className="mb-3 rounded-md border border-warn/40 bg-warn/10 px-3 py-1.5 text-xs text-warn">
          Filters active — headline KPIs reflect full dataset
        </p>
      )}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <KpiTile label="Current MRR" value={h?.latest_total_mrr_usd} format="currency" caption="per month, Dec 2024" />
        <KpiTile label="Revenue per user" value={h?.arpu_session_revenue_usd} format="currency" caption="session revenue, 2021–2024" />
        <KpiTile label="Listening hours" value={h?.total_listening_hours} format="raw" caption="across four years" />
        <KpiTile label="Skip rate" value={h?.skip_rate_pct} format="percent100" caption="of all sessions" />
        <KpiTile label="Fraud-flagged users" value={h?.fraud_pct} format="percent100" tone="bad" caption={h ? `${h.fraud_flagged_users} of ${h.total_users} users` : undefined} />
        <KpiTile label="MRR at risk" value={f?.fraud_current_mrr} format="currency" tone="bad" caption={f ? `${f.fraud_mrr_pct}% of MRR is from fraud-flagged users` : undefined} />
      </div>

      <div className="mt-3 grid gap-3 xl:grid-cols-[2fr_1fr]">
        <ChartCard
          title="Monthly recurring revenue"
          why="MRR is the recurring revenue the platform can plan on. A steady climb with no negative month says the subscription base is growing, but half of it is flagged as fraud."
          raw={data.mrr_decomposition}
          rows={mrr}
          supports={['dateRange']}
          height={236}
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
        <Panel title="Health scorecard" why="Five signals, each rated against a fixed threshold, so a reader sees where to look first. Fraud risk and retention use the thresholds in the requirements; the other three use thresholds chosen for this dashboard.">
          <ul className="divide-y divide-line">
            {scorecard.map((s) => (
              <li key={s.key} data-status={s.status} className="flex items-center gap-3 py-[7px]">
                <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${STATUS_STYLE[s.status].dot}`} aria-hidden />
                <div className="min-w-0 flex-1">
                  <div className="text-sm text-body">{s.label}</div>
                  <div className="text-[11px] text-muted">{s.detail}</div>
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
        <div className="mt-3 grid gap-3 lg:grid-cols-2">
          <Panel title="Top 3 findings">
            <ol className="space-y-2 text-[13px] leading-snug text-muted">
              {n.top_3_findings.map((item, i) => (
                <li key={i} className="flex gap-3">
                  <span className="font-mono text-accent">{i + 1}</span>
                  <p><Inline text={item.raw} /></p>
                </li>
              ))}
            </ol>
          </Panel>
          <Panel title="Top 3 recommendations">
            <ol className="space-y-2 text-[13px] leading-snug text-muted">
              {n.top_3_recommendations.map((item, i) => (
                <li key={i} className="flex gap-3">
                  <span className="font-mono text-accent">{i + 1}</span>
                  <p><Inline text={item.raw} /></p>
                </li>
              ))}
            </ol>
          </Panel>
        </div>
      )}
    </TabShell>
  );
}
