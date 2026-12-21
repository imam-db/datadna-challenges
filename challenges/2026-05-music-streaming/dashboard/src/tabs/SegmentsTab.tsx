import { useState } from 'react';
import { ChartCard, Panel } from '../components/ChartCard';
import { TabShell } from '../components/TabShell';
import { MoreDetail } from '../components/MoreDetail';
import { useData, useFilters } from '../store';
import { applyFilters, type FilterDimension, type Row } from '../lib/filters';
import { selectionFrom } from '../lib/cubes';
import { churnByEngagement, freeConversion, freeMonths, ltvRows as ltvView, migrationMatrix, tierMix } from '../lib/views';
import { TIERS, migrationSankey, visibleTiers } from '../lib/shape';
import { COLORS } from '../charts/echarts';
import { GRID, fmtCurrency0, tipRows } from '../charts/common';
import { formatCurrency, formatPercent } from '../lib/formatters';

const n = (v: unknown) => (typeof v === 'number' ? v : 0);
const TIER_COLOR: Record<string, string> = { Free: COLORS.slate, Premium: COLORS.accent, Family: COLORS.blue };

type Segment = 'tier' | 'country' | 'age';

export function SegmentsTab() {
  const data = useData();
  const { state } = useFilters();
  const [segment, setSegment] = useState<Segment>('tier');
  const tiers = visibleTiers(state.tiers);

  // Filter cubes (ADR 0005); the fixed tables when the data has none.
  const sel = selectionFrom(state, data);
  const mixV = tierMix(data, sel, 'c');
  const users: FilterDimension[] | undefined = mixV ? ['country', 'tier'] : undefined;
  const byCountry = mixV ?? applyFilters(data.tier_by_country, state, ['country']);
  const byAge = tierMix(data, sel, 'age') ?? ((data.tier_by_age ?? []) as Row[]);

  const ltvSource: Record<Segment, { rows: Row[] | undefined; key: string; label: string }> = {
    tier: { rows: data.ltv_by_tier, key: 'subscription_tier', label: 'Tier' },
    country: { rows: data.ltv_by_country, key: 'country_name', label: 'Country' },
    age: { rows: data.ltv_by_age, key: 'age_group', label: 'Age group' },
  };
  const ltv = ltvSource[segment];
  const ltvRows = ltvView(data, sel, segment === 'tier' ? 't' : segment === 'country' ? 'c' : 'age')
    ?? (segment === 'tier' ? applyFilters(ltv.rows, state, ['tier']) : segment === 'country' ? applyFilters(ltv.rows, state, ['country']) : (ltv.rows ?? []));

  // User-history cards follow country and tier through the cubes; older data falls back to the fixed tables.
  const migrationV = migrationMatrix(data, sel);
  const churnV = churnByEngagement(data, sel);
  const fcV = freeConversion(data, sel);
  const fm = freeMonths(data, sel);
  const fmFirst = fm?.[0];
  const fmLast = fm?.at(-1);
  const sankey = migrationSankey(migrationV ?? data.tier_migration_matrix);
  const churn = churnV ?? data.churn_by_engagement ?? [];
  // Newer data says what the churn was; older data has only the churn rate.
  const detailed = churn.length > 0 && churn.every((r) => r.paid_cancel_rate !== undefined);
  const top = churn.at(-1);
  const pct = (v: unknown) => `${(n(v) * 100).toFixed(0)}%`;
  const churnSeries = detailed
    ? [
        { name: 'Any churn event', key: 'churn_rate', color: COLORS.slate },
        { name: 'Paid cancellation', key: 'paid_cancel_rate', color: COLORS.warn },
        { name: 'Paying now', key: 'paying_now_rate', color: COLORS.accent },
      ]
    : [{ name: 'Churn rate', key: 'churn_rate', color: COLORS.warn }];
  const fc = fcV ?? data.free_conversion;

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
          title="Lifetime value comparison"
          why="Average lifetime value per user (subscription plus session revenue), by the segment you pick."
          raw={ltv.rows}
          rows={ltvRows}
          supports={users ?? (segment === 'tier' ? ['tier'] : segment === 'country' ? ['country'] : [])}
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
        {fm ? (
        <ChartCard
          title="Free users who listened more last month upgrade more" headline
          why="Users who signed up on Free, each 30-day stretch until their first upgrade: the share that upgraded, grouped by how many sessions they had on Free in the 30 days before. User-driven upgrades have a trigger such as organic, ads or promotions; reconciliation upgrades are recorded by the system."
          raw={fm}
          rows={fm}
          supports={['country', 'tier']}
          height={240}
          build={() => ({
            grid: { ...GRID, top: 32, bottom: 36 },
            legend: { top: 0, left: 0 },
            tooltip: {
              trigger: 'axis', axisPointer: { type: 'shadow' },
              formatter: (ps: { dataIndex: number }[]) => {
                const r = fm[ps[0].dataIndex];
                return tipRows(`${r.bucket} sessions in the 30 days before`, [
                  ['Upgraded', formatPercent(r.rate)],
                  ['User-driven', formatPercent(r.user_rate)],
                  ['Reconciliation', formatPercent(r.recon_rate)],
                  ['30-day stretches on Free', String(r.months)],
                ]);
              },
            },
            xAxis: { type: 'category', name: 'Sessions on Free, previous 30 days', nameLocation: 'middle', nameGap: 26, data: fm.map((r) => r.bucket), axisLabel: { interval: 0 } },
            yAxis: { type: 'value', axisLabel: { formatter: (v: number) => `${(v * 100).toFixed(0)}%` } },
            series: [
              { name: 'User-driven', type: 'bar', stack: 'up', barMaxWidth: 32, data: fm.map((r) => r.user_rate), itemStyle: { color: COLORS.accent } },
              { name: 'Reconciliation', type: 'bar', stack: 'up', barMaxWidth: 32, data: fm.map((r) => r.recon_rate), itemStyle: { color: COLORS.slate } },
            ],
          })}
          note={
            fm.length > 1 && fmFirst && fmLast ? (
              <>
                After 30 days with {fmLast.bucket} sessions on Free, <span className="text-accent">{formatPercent(fmLast.rate)}</span> upgraded in the next 30 days, against {formatPercent(fmFirst.rate)} after {fmFirst.bucket === '0' ? 'none' : `${fmFirst.bucket} sessions`}. How they listen (skips, session length, discovery) makes little difference.
              </>
            ) : (
              'No Free listeners in this selection.'
            )
          }
        />
        ) : (
        <Panel title="Heavy Free listeners upgrade far more often than light ones" headline supports={fcV ? ['country', 'tier'] : []} why={`Share of Free listeners who later upgraded. Heavy listeners (the top quarter by sessions${fc ? `, ${fc.heavy_threshold_sessions} or more` : ""}) upgrade far more often than light ones.`}>
          {fc && fc.heavy_free_users + fc.light_free_users === 0 ? (
            <p className="py-10 text-center text-sm text-muted">No Free listeners in this selection.</p>
          ) : fc ? (
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-line p-3">
                <div className="font-mono text-[11px] uppercase tracking-wider text-muted">Heavy free users</div>
                <div className="font-heading text-3xl text-accent">{formatPercent(fc.heavy_free_conversion_pct, { inputRange: '0-100' })}</div>
                <div className="text-xs text-muted">{fc.heavy_free_users} users, {fc.heavy_threshold_sessions}+ sessions</div>
              </div>
              <div className="rounded-lg border border-line p-3">
                <div className="font-mono text-[11px] uppercase tracking-wider text-muted">Light free users</div>
                <div className="font-heading text-3xl text-body">{formatPercent(fc.light_free_conversion_pct, { inputRange: '0-100' })}</div>
                <div className="text-xs text-muted">{fc.light_free_users} users</div>
              </div>
            </div>
          ) : (
            <p className="py-10 text-center text-sm text-muted">Data not available</p>
          )}
        </Panel>
        )}
        <ChartCard
          title="Early heavy listeners have more churn events but do not leave" headline
          why="Users grouped by how much they listened in their first 90 days. A churn event in this data is often not a user leaving: most are Free-to-Free records with no MRR, and most users keep listening after one. A paid cancellation is a churn event from Premium or Family."
          raw={data.churn_by_engagement}
          rows={churn}
          supports={churnV ? ['country', 'tier'] : []}
          height={detailed ? 220 : 190}
          build={() => ({
            grid: { ...GRID, top: detailed ? 32 : 20 },
            ...(detailed ? { legend: { top: 0, left: 0 } } : {}),
            tooltip: {
              trigger: 'axis', axisPointer: { type: 'shadow' },
              formatter: (ps: { dataIndex: number }[]) => {
                const r = churn[ps[0].dataIndex];
                return tipRows(String(r.engagement_bucket), [
                  ...churnSeries.map((s) => [s.name, formatPercent(r[s.key])] as [string, string]),
                  ...(detailed ? [['Paid cancellers who upgraded again', `${r.came_back_count} of ${r.paid_cancel_count}`] as [string, string]] : []),
                  ['Users', String(r.user_count)],
                  ['Avg sessions (90d)', n(r.avg_sessions_90d).toFixed(1)],
                ]);
              },
            },
            xAxis: { type: 'category', data: churn.map((r) => String(r.engagement_bucket)), axisLabel: { interval: 0 } },
            yAxis: { type: 'value', max: detailed ? 1 : undefined, axisLabel: { formatter: (v: number) => `${(v * 100).toFixed(0)}%` } },
            series: churnSeries.map((s) => ({
              name: s.name, type: 'bar', barMaxWidth: 28, data: churn.map((r) => n(r[s.key])), itemStyle: { color: s.color },
              ...(detailed ? {} : { label: { show: true, position: 'top', color: COLORS.body, formatter: (p: { value: number }) => pct(p.value) } }),
            })),
          })}
          note={
            detailed && top ? (
              <>
                The heaviest early listeners have the most churn events ({pct(top.churn_rate)}), but they do not leave: <span className="text-accent">{pct(top.paying_now_rate)} pay now</span>, {top.came_back_count} of {top.paid_cancel_count} who cancelled a paid plan upgraded again, and {n(top.stopped_count) === 0 ? 'none' : String(top.stopped_count)} stopped listening.
              </>
            ) : (
              'The pattern holds without fraud-flagged users: switch them to Exclude to see it.'
            )
          }
        />
      </div>

      <MoreDetail count={3} className="mt-3">
        <div className="space-y-3">
        <div className="grid gap-3 xl:grid-cols-3">
          <ChartCard
            title="Tier mix by country"
            why="How each market splits across Free, Premium and Family. A large Free share leaves the most room for upgrades."
            raw={data.tier_by_country}
            rows={byCountry}
            supports={['country', 'tier']}
            height={300}
            build={() => stackOption(byCountry, 'country_name')}
          />
          <ChartCard
            title="Tier mix by age group"
            why="How each age group splits across Free, Premium and Family."
            raw={data.tier_by_age}
            rows={byAge}
            supports={users ?? ['tier']}
            height={300}
            build={() => stackOption(byAge, 'age_group')}
          />
        </div>
        <div>
          <ChartCard
            title="Tier migration"
            why="Tier changes between Free, Premium and Family. Flows into Free are lost MRR."
            raw={data.tier_migration_matrix}
            rows={sankey.links}
            supports={migrationV ? ['country', 'tier'] : []}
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
        </div>
      </MoreDetail>
    </TabShell>
  );
}
