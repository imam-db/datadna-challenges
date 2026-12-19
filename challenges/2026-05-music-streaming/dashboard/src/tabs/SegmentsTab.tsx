import { useState } from 'react';
import { ChartCard, Panel } from '../components/ChartCard';
import { TabShell } from '../components/TabShell';
import { useData, useFilters } from '../store';
import { applyFilters, type Row } from '../lib/filters';
import { TIERS, migrationSankey, visibleTiers } from '../lib/shape';
import { COLORS } from '../charts/echarts';
import { GRID, fmtCurrency0, tipRows } from '../charts/common';
import { retentionHeatmap } from '../charts/options';
import { formatCurrency, formatPercent } from '../lib/formatters';

const n = (v: unknown) => (typeof v === 'number' ? v : 0);
const TIER_COLOR: Record<string, string> = { Free: COLORS.slate, Premium: COLORS.accent, Family: COLORS.blue };

type Segment = 'tier' | 'country' | 'age';

export function SegmentsTab() {
  const data = useData();
  const { state } = useFilters();
  const [segment, setSegment] = useState<Segment>('tier');
  const tiers = visibleTiers(state.tiers);

  const byCountry = applyFilters(data.tier_by_country, state, ['country']);
  const byAge = (data.tier_by_age ?? []) as Row[];

  const ltvSource: Record<Segment, { rows: Row[] | undefined; key: string; label: string }> = {
    tier: { rows: data.ltv_by_tier, key: 'subscription_tier', label: 'Tier' },
    country: { rows: data.ltv_by_country, key: 'country_name', label: 'Country' },
    age: { rows: data.ltv_by_age, key: 'age_group', label: 'Age group' },
  };
  const ltv = ltvSource[segment];
  const ltvRows = segment === 'tier' ? applyFilters(ltv.rows, state, ['tier']) : segment === 'country' ? applyFilters(ltv.rows, state, ['country']) : (ltv.rows ?? []);

  const sankey = migrationSankey(data.tier_migration_matrix);
  const churn = data.churn_by_engagement ?? [];
  const fc = data.free_conversion;

  const stackOption = (rows: Row[], key: string) => ({
    grid: { ...GRID, top: 32 },
    legend: { top: 0, left: 0 },
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: (v: number) => `${v.toFixed(1)}%` },
    xAxis: { type: 'category', data: rows.map((r) => String(r[key])), axisLabel: { interval: 0, rotate: rows.length > 6 ? 30 : 0 } },
    yAxis: { type: 'value', max: 100, axisLabel: { formatter: '{value}%' } },
    series: tiers.map((t) => ({ name: t, type: 'bar', stack: 'share', data: rows.map((r) => n(r[t])), itemStyle: { color: TIER_COLOR[t] } })),
  });

  return (
    <TabShell tab="segments">
      <div className="grid gap-3 xl:grid-cols-3">
        <ChartCard
          title="Cohort retention"
          why="Share of each signup cohort still subscribed after 30 days to two years. Blank cells are windows the cohort is too young to have reached."
          raw={data.cohort_retention}
          height={300}
          build={() => retentionHeatmap(data.cohort_retention!)}
        />
        <ChartCard
          title="Tier mix by country"
          why="How each market splits across Free, Premium and Family. Markets with a large Free share have the most room for upgrades."
          raw={data.tier_by_country}
          rows={byCountry}
          supports={['country', 'tier']}
          height={300}
          build={() => stackOption(byCountry, 'country_name')}
        />
        <ChartCard
          title="Tier mix by age group"
          why="Which age groups lean towards paid tiers. Use it to aim upgrade offers at the groups that are still mostly on Free."
          raw={data.tier_by_age}
          rows={byAge}
          supports={['tier']}
          height={300}
          build={() => stackOption(byAge, 'age_group')}
        />
      </div>

      <div className="mt-3 grid gap-3 xl:grid-cols-3">
        <ChartCard
          title="Lifetime value comparison"
          why="Average lifetime value (subscription plus session revenue) per user, by the segment you pick. It shows which kinds of user are worth acquiring and keeping."
          raw={ltv.rows}
          rows={ltvRows}
          supports={segment === 'tier' ? ['tier'] : segment === 'country' ? ['country'] : []}
          height={250}
          build={() => ({
            grid: { ...GRID, top: 8 },
            tooltip: {
              trigger: 'axis', axisPointer: { type: 'shadow' },
              formatter: (ps: { dataIndex: number }[]) => {
                const r = ltvRows[ps[0].dataIndex];
                return tipRows(String(r[ltv.key]), [['Avg LTV', formatCurrency(n(r.avg_ltv ?? r.avg_total_ltv), { precision: 0 })], ['Users', String(r.user_count)]]);
              },
            },
            xAxis: { type: 'category', data: ltvRows.map((r) => String(r[ltv.key])), axisLabel: { interval: 0, rotate: ltvRows.length > 6 ? 30 : 0 } },
            yAxis: { type: 'value', axisLabel: { formatter: fmtCurrency0 } },
            series: [{ type: 'bar', barWidth: 22, data: ltvRows.map((r) => n(r.avg_ltv ?? r.avg_total_ltv)), itemStyle: { color: COLORS.accent } }],
          })}
          note={
            <div role="radiogroup" aria-label="Segment" className="flex gap-1.5">
              {(['tier', 'country', 'age'] as Segment[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  role="radio"
                  aria-checked={segment === s}
                  onClick={() => setSegment(s)}
                  className={`rounded-full border px-3 py-1 text-xs ${segment === s ? 'border-accent bg-accent/10 text-accent' : 'border-line text-muted hover:border-accent'}`}
                >
                  By {ltvSource[s].label.toLowerCase()}
                </button>
              ))}
            </div>
          }
        />
        <Panel title="Free-to-paid conversion" why="Heavy free listeners convert to a paid tier far more often than light ones, so engagement depth is a usable signal for targeting upgrade offers.">
          {fc ? (
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-line p-3">
                <div className="font-mono text-[10px] uppercase tracking-wider text-muted">Heavy free users</div>
                <div className="font-heading text-3xl text-accent">{formatPercent(fc.heavy_free_conversion_pct, { inputRange: '0-100' })}</div>
                <div className="text-xs text-muted">{fc.heavy_free_users} users, {fc.heavy_threshold_sessions}+ sessions</div>
              </div>
              <div className="rounded-lg border border-line p-3">
                <div className="font-mono text-[10px] uppercase tracking-wider text-muted">Light free users</div>
                <div className="font-heading text-3xl text-body">{formatPercent(fc.light_free_conversion_pct, { inputRange: '0-100' })}</div>
                <div className="text-xs text-muted">{fc.light_free_users} users</div>
              </div>
            </div>
          ) : (
            <p className="py-10 text-center text-sm text-muted">Data not available</p>
          )}
        </Panel>
        <ChartCard
          title="Churn by early engagement"
          why="Churn rate by how much users listened in their first 90 days. It rises with engagement, which looks backwards; see the caveat."
          raw={data.churn_by_engagement}
          height={190}
          build={() => ({
            grid: { ...GRID, top: 20 },
            tooltip: {
              trigger: 'axis', axisPointer: { type: 'shadow' },
              formatter: (ps: { dataIndex: number }[]) => {
                const r = churn[ps[0].dataIndex];
                return tipRows(String(r.engagement_bucket), [['Churn rate', formatPercent(r.churn_rate)], ['Users', String(r.user_count)], ['Avg sessions (90d)', n(r.avg_sessions_90d).toFixed(1)]]);
              },
            },
            xAxis: { type: 'category', data: churn.map((r) => String(r.engagement_bucket)), axisLabel: { interval: 0 } },
            yAxis: { type: 'value', axisLabel: { formatter: (v: number) => `${(v * 100).toFixed(0)}%` } },
            series: [{ type: 'bar', barWidth: 28, data: churn.map((r) => n(r.churn_rate)), itemStyle: { color: COLORS.warn }, label: { show: true, position: 'top', color: COLORS.body, formatter: (p: { value: number }) => `${(p.value * 100).toFixed(0)}%` } }],
          })}
          note="Caveat: fraud-flagged accounts churn more and also rack up the most sessions, so this chart is confounded by fraud. The signal likely reverses for genuine users."
        />
      </div>

      <div className="mt-3">
        <ChartCard
          title="Tier migration"
          why="Where subscribers move between tiers. Thick flows into Free or out of Premium point to where revenue leaks."
          raw={data.tier_migration_matrix}
          rows={sankey.links}
          height={260}
          build={() => ({
            tooltip: { trigger: 'item' },
            series: [{
              type: 'sankey', left: 8, right: 90, top: 8, bottom: 8, nodeWidth: 14, nodeGap: 12, emphasis: { focus: 'adjacency' },
              data: sankey.nodes.map((nd) => ({ ...nd, itemStyle: { color: TIER_COLOR[nd.name.split(' (')[0]] ?? COLORS.slate } })),
              links: sankey.links,
              lineStyle: { color: 'gradient', opacity: 0.35, curveness: 0.5 },
              label: { color: COLORS.body, formatter: (p: { name: string }) => p.name },
            }],
          })}
          note={`Events where the tier changed, from ${TIERS.join(', ')}; same-tier events (retention, signup) are excluded.`}
        />
      </div>
    </TabShell>
  );
}
