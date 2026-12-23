import { ChartCard, Panel } from '../components/ChartCard';
import { TabShell } from '../components/TabShell';
import { SortableTable } from '../components/SortableTable';
import { useData, useFilters } from '../store';
import { applyFilters, type FilterDimension } from '../lib/filters';
import { selectionFrom } from '../lib/cubes';
import { cancellationSummary, cancellations, cohortRows, countryMoney, mrrRows, revenueByTier, upgradeBatch, upgradesByKind } from '../lib/views';
import { monthLabel } from '../lib/periods';
import { mergeCountryRevenue, lastN } from '../lib/shape';
import { COLORS } from '../charts/echarts';
import { pctValue, CONTEXT, CONTEXT_DARK, GRID, SUBJECT, TIER_COLOR, dimStyle, fmtCurrency0, tipRows, yearTick } from '../charts/common';
import { retentionHeatmap } from '../charts/options';
import { callout, twoPanels } from '../lib/panels';
import { formatCurrency, formatPercent } from '../lib/formatters';

export function RevenueTab() {
  const data = useData();
  const { state, actions } = useFilters();
  // Filter cubes (ADR 0005); the fixed tables when the data has none.
  const sel = selectionFrom(state, data);
  const mrrV = mrrRows(data, sel);
  const cubes = mrrV !== null;
  const all: FilterDimension[] = cubes ? ['country', 'tier', 'dateRange'] : ['dateRange'];
  const users: FilterDimension[] | undefined = cubes ? ['country', 'tier'] : undefined;
  const mrr = mrrV ?? applyFilters(data.mrr_decomposition, state, ['dateRange']);
  const churn = lastN(cancellations(data, sel) ?? applyFilters(data.monthly_churn, state, ['dateRange']), 12);
  const cancelSum = cancellationSummary(churn);
  const tiers = revenueByTier(data, sel) ?? data.revenue_by_tier ?? [];
  const countries = countryMoney(data, sel) ?? mergeCountryRevenue(data.revenue_by_country, data.mrr_by_country);
  const cohorts = cohortRows(data, sel) ?? data.cohort_retention;
  const upgrades = upgradesByKind(data, sel);
  const batch = upgrades ? upgradeBatch(upgrades) : null;

  return (
    <TabShell tab="revenue">
      <div className="grid gap-3 xl:grid-cols-3">
        <ChartCard
          className="xl:col-span-2"
          title="MRR decomposition"
          why={cubes
            ? "Each month's change in MRR: new subscribers and upgrades add (blue), downgrades and cancellations subtract (grey). The lower panel is MRR at the end of each month. Over all users the changes add up to $5 more than current subscriptions: a small gap in the source data."
            : "Each month's change in MRR: new subscribers and upgrades add, downgrades and cancellations subtract. The lower panel is MRR, the running total of those changes. It ends at $8,143.50, $5 above the $8,138.50 that current subscriptions add up to: a small gap in the source data."}
          raw={data.mrr_decomposition}
          rows={mrr}
          supports={all}
          height={300}
          build={() => ({
            legend: { top: 0, left: 0, data: ['New', 'Expansion', 'Contraction', 'Churned'] },
            tooltip: { trigger: 'axis', valueFormatter: (v: number) => formatCurrency(v, { precision: 0 }) },
            ...twoPanels(mrr.map((r) => r.year_month),
              {
                name: 'Change in MRR', yAxis: { axisLabel: { formatter: fmtCurrency0 } },
                series: [
                  { name: 'New', type: 'bar', stack: 'delta', data: mrr.map((r) => r.net_new), itemStyle: { color: SUBJECT } },
                  { name: 'Expansion', type: 'bar', stack: 'delta', data: mrr.map((r) => r.expansion), itemStyle: { color: '#2a6680' } },
                  { name: 'Contraction', type: 'bar', stack: 'delta', data: mrr.map((r) => r.contraction), itemStyle: { color: CONTEXT_DARK } },
                  { name: 'Churned', type: 'bar', stack: 'delta', data: mrr.map((r) => r.churned), itemStyle: { color: CONTEXT } },
                ],
              },
              { name: 'MRR, end of month', yAxis: { axisLabel: { formatter: fmtCurrency0 } }, series: [{ name: 'MRR', type: 'line', showSymbol: false, data: mrr.map((r) => r.cumulative_mrr), lineStyle: { color: COLORS.body, width: 2 }, itemStyle: { color: COLORS.body } }] },
              { top: 50, xAxis: { axisLabel: { formatter: yearTick, interval: 0 } } }),
          })}
        />
        <ChartCard
          title="Revenue by tier"
          why="Each tier's share of sessions and of session revenue, and revenue per listener, by the tier each session was played on. Users who changed tier count in each tier they listened in. Click a slice to filter the dashboard to users now on that tier."
          raw={data.revenue_by_tier}
          rows={tiers}
          supports={cubes ? ['country', 'tier'] : ['tier']}
          height={230}
          onClick={(p) => actions.toggleTier(p.name)}
          build={() => ({
            tooltip: {
              formatter: (p: { name: string }) => {
                const r = tiers.find((t) => t.subscription_tier === p.name)!;
                return tipRows(p.name, [
                  ['Session share', formatPercent(r.session_share_pct, { inputRange: '0-100' })],
                  ['Revenue share', formatPercent(r.revenue_share_pct, { inputRange: '0-100' })],
                  ['Revenue / listener', formatCurrency(r.arpu)],
                ]);
              },
            },
            legend: { bottom: 0 },
            series: [{
              type: 'pie', name: 'Revenue share', tooltip: { valueFormatter: pctValue }, radius: ['48%', '72%'], center: ['50%', '45%'], avoidLabelOverlap: true,
              label: { color: COLORS.body, formatter: '{b}\n{d}%' },
              itemStyle: { borderColor: COLORS.surface, borderWidth: 2 },
              data: tiers.map((t) => ({ name: t.subscription_tier, value: t.revenue_share_pct, itemStyle: dimStyle(state.tiers, t.subscription_tier, TIER_COLOR[t.subscription_tier] ?? CONTEXT) })),
            }],
          })}
          note={
            <table className="w-full text-[11px]">
              <thead><tr className="text-left text-muted"><th className="font-normal">Tier</th><th className="text-right font-normal">Session share</th><th className="text-right font-normal">Revenue share</th><th className="text-right font-normal">Revenue / listener</th></tr></thead>
              <tbody>
                {tiers.map((t) => (
                  <tr key={t.subscription_tier}><td>{t.subscription_tier}</td><td className="text-right">{formatPercent(t.session_share_pct, { inputRange: '0-100' })}</td><td className="text-right">{formatPercent(t.revenue_share_pct, { inputRange: '0-100' })}</td><td className="text-right">{formatCurrency(t.arpu)}</td></tr>
                ))}
              </tbody>
            </table>
          }
        />
      </div>

      <div className="mt-3 grid gap-3 xl:grid-cols-3">
        <ChartCard
          title="MRR by country"
          why="MRR by home market at the end of the period. The tooltip also shows the market's share of session revenue and the share of its users who pay. Click a bar to filter the dashboard to that market."
          raw={data.mrr_by_country}
          rows={countries}
          supports={cubes ? ['country', 'tier', 'dateRange'] : ['country']}
          height={290}
          onClick={(p) => {
            const c = countries.find((r) => r.country_name === p.name);
            if (c) actions.toggleCountry(c.country_code);
          }}
          build={() => {
            const sorted = [...countries].reverse();
            return {
              grid: { ...GRID, top: 8 },
              tooltip: {
                trigger: 'axis', axisPointer: { type: 'shadow' },
                formatter: (ps: { name: string }[]) => {
                  const c = countries.find((r) => r.country_name === ps[0].name)!;
                  return tipRows(c.country_name, [
                    ['MRR', formatCurrency(c.total_mrr, { precision: 0 })],
                    ['MRR share', formatPercent(c.mrr_share_pct, { inputRange: '0-100' })],
                    ['Revenue share', formatPercent(c.revenue_share_pct, { inputRange: '0-100' })],
                    ['Paid share', c.paid_share_pct == null ? '—' : formatPercent(c.paid_share_pct, { inputRange: '0-100' })],
                  ]);
                },
              },
              xAxis: { type: 'value', axisLabel: { formatter: fmtCurrency0 } },
              yAxis: { type: 'category', data: sorted.map((c) => c.country_name) },
              series: [{ type: 'bar', barWidth: 14, data: sorted.map((c) => ({ value: c.total_mrr, itemStyle: dimStyle(state.countries, c.country_code, SUBJECT) })) }],
            };
          }}
        />
        <ChartCard
          title="Cohort retention"
          why="Share of each signup cohort still subscribed after 30 days to two years. Blank cells are windows the cohort is too young to have reached."
          raw={data.cohort_retention}
          rows={cohorts}
          supports={users}
          height={290}
          build={() => retentionHeatmap(cohorts!, data.headline_numbers?.data_end)}
        />
        <Panel
          title="Cancellations by month"
          supports={all}
          why={cancelSum
            ? 'Paid cancellations (from Premium or Family) in each of the last 12 months, how many of those users upgraded again later, the MRR cancelled, and the MRR of the ones that did not come back. Churn events from Free cost no MRR and are left out. Click a column header to sort.'
            : 'Cancellations in each of the last 12 months and the MRR they cost. Click a column header to sort.'}
        >
          {churn.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted">{data.monthly_churn ? 'No data for current filter selection' : 'Data not available'}</p>
          ) : (
            <>
              {cancelSum && (
                <p className="mb-2 text-xs text-muted">
                  {cancelSum.paid} paid cancellations in {cancelSum.months} months, <span className="text-body">{formatCurrency(cancelSum.mrrPerMonth)} of MRR a month</span>. {cancelSum.cameBack} of them upgraded again later; the rest are <span className="text-body">{formatCurrency(cancelSum.notBackPerMonth)} a month</span>.
                </p>
              )}
              <SortableTable
                caption="Cancellations by month, last 12 months"
                columns={cancelSum
                  ? [
                      { key: 'year_month', label: 'Month' },
                      { key: 'paid_cancellations', label: 'Paid', align: 'right' },
                      { key: 'came_back', label: 'Back', align: 'right' },
                      { key: 'revenue_lost', label: 'MRR lost', format: 'currency', align: 'right' },
                      { key: 'mrr_not_back', label: 'Not back', format: 'currency', align: 'right' },
                    ]
                  : [
                      { key: 'year_month', label: 'Month' },
                      { key: 'churn_count', label: 'Cancellations', align: 'right' },
                      { key: 'revenue_lost', label: 'MRR lost', format: 'currency', align: 'right' },
                    ]}
                rows={churn}
                defaultSort={{ key: 'year_month', dir: 'desc' }}
              />
            </>
          )}
        </Panel>
      </div>

      <div className="mt-3">
        <ChartCard
          title="The December 2024 peak is a reconciliation batch, not customers upgrading" headline
          why="Upgrade events each month, split by what triggered them. User-driven: organic, ads, promotions, referrals and content launches. Reconciliation: tier changes the system records to bring a subscription in line. The December peaks were the open question in the findings."
          raw={upgrades}
          rows={upgrades ?? undefined}
          supports={all}
          height={240}
          build={() => {
            const rows = upgrades!;
            return {
              grid: { ...GRID, top: 32 },
              legend: { top: 0, left: 0 },
              tooltip: {
                trigger: 'axis', axisPointer: { type: 'shadow' },
                formatter: (ps: { dataIndex: number }[]) => {
                  const r = rows[ps[0].dataIndex];
                  return tipRows(monthLabel(r.year_month), [
                    ['User-driven', String(r.user)],
                    ['Reconciliation', String(r.recon)],
                    ...(r.batch ? [['Last-day batch', String(r.batch)] as [string, string]] : []),
                    ['All upgrades', String(r.user + r.recon + r.batch)],
                  ]);
                },
              },
              xAxis: { type: 'category', data: rows.map((r) => r.year_month), axisLabel: { formatter: yearTick, interval: 0 }, axisTick: { show: false } },
              yAxis: { type: 'value' },
              series: [
                { name: 'User-driven', type: 'bar', stack: 'up', data: rows.map((r) => r.user), itemStyle: { color: CONTEXT } },
                { name: 'Reconciliation', type: 'bar', stack: 'up', data: rows.map((r) => r.recon), itemStyle: { color: CONTEXT_DARK } },
                { name: 'Last-day batch', type: 'bar', stack: 'up', data: rows.map((r) => r.batch), itemStyle: { color: SUBJECT },
                  ...(batch ? { markPoint: callout(rows.filter((r) => r.batch > 0).map((r) => ({ x: String(r.year_month), y: r.user + r.recon + r.batch, text: `${r.batch} in one batch`, position: 'left', distance: 14 })), { color: SUBJECT, dot: false }) } : {}) },
              ],
            };
          }}
          note={
            batch ? (
              <>
                The {monthLabel(batch.month)} peak is mostly one batch: <span className="text-body">{batch.batch} upgrades</span> stamped 00:00 on the last day of the data, all reconciliation, setting each user to the tier in the user table. Without it the month had {batch.withoutBatch} upgrades{batch.otherMonths !== null ? `, against ${batch.otherMonths.toFixed(1)} a month in the rest of ${batch.month.slice(0, 4)}` : ''}. Earlier Decembers show no campaign: user-driven upgrades stay close to other months.
              </>
            ) : (
              'The selected months do not include the last-day reconciliation batch.'
            )
          }
        />
      </div>
    </TabShell>
  );
}
