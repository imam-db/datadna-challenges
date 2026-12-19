import { ChartCard, Panel } from '../components/ChartCard';
import { TabShell } from '../components/TabShell';
import { SortableTable } from '../components/SortableTable';
import { useData, useFilters } from '../store';
import { applyFilters } from '../lib/filters';
import { mergeCountryRevenue, lastN } from '../lib/shape';
import { COLORS, PALETTE } from '../charts/echarts';
import { GRID, dimStyle, fmtCurrency0, tipRows, yearTick } from '../charts/common';
import { retentionHeatmap } from '../charts/options';
import { formatCurrency, formatPercent } from '../lib/formatters';

export function RevenueTab() {
  const data = useData();
  const { state, actions } = useFilters();
  const mrr = applyFilters(data.mrr_decomposition, state, ['dateRange']);
  const churn = lastN(applyFilters(data.monthly_churn, state, ['dateRange']), 12);
  const tiers = data.revenue_by_tier ?? [];
  const countries = mergeCountryRevenue(data.revenue_by_country, data.mrr_by_country);

  return (
    <TabShell tab="revenue">
      <div className="grid gap-3 xl:grid-cols-3">
        <ChartCard
          className="xl:col-span-2"
          title="MRR decomposition"
          why="Shows where monthly recurring revenue comes from and leaks: new subscribers and upgrades add, downgrades and cancellations subtract. The line is MRR, the running total of those changes. It ends at $8,143.50, $5 above the $8,138.50 that current subscriptions add up to: a small gap in the source data."
          raw={data.mrr_decomposition}
          rows={mrr}
          supports={['dateRange']}
          height={300}
          build={() => ({
            grid: { ...GRID, top: 36 },
            legend: { top: 0, left: 0 },
            tooltip: { trigger: 'axis', valueFormatter: (v: number) => formatCurrency(v, { precision: 0 }) },
            xAxis: { type: 'category', data: mrr.map((r) => r.year_month), axisLabel: { formatter: yearTick, interval: 0 } },
            yAxis: [
              { type: 'value', axisLabel: { formatter: fmtCurrency0 } },
              { type: 'value', axisLabel: { formatter: fmtCurrency0 }, splitLine: { show: false } },
            ],
            series: [
              { name: 'New', type: 'bar', stack: 'delta', data: mrr.map((r) => r.net_new), itemStyle: { color: COLORS.accent } },
              { name: 'Expansion', type: 'bar', stack: 'delta', data: mrr.map((r) => r.expansion), itemStyle: { color: COLORS.blue } },
              { name: 'Contraction', type: 'bar', stack: 'delta', data: mrr.map((r) => r.contraction), itemStyle: { color: COLORS.warn } },
              { name: 'Churned', type: 'bar', stack: 'delta', data: mrr.map((r) => r.churned), itemStyle: { color: COLORS.bad } },
              { name: 'MRR', type: 'line', yAxisIndex: 1, showSymbol: false, data: mrr.map((r) => r.cumulative_mrr), lineStyle: { color: COLORS.body, width: 2 }, itemStyle: { color: COLORS.body } },
            ],
          })}
        />
        <ChartCard
          title="Revenue by tier"
          why="Compares each tier's share of sessions and of revenue, with revenue per user. Click a slice to filter the whole dashboard to that tier."
          raw={data.revenue_by_tier}
          rows={tiers}
          supports={['tier']}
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
              type: 'pie', radius: ['48%', '72%'], center: ['50%', '45%'], avoidLabelOverlap: true,
              label: { color: COLORS.body, formatter: '{b}\n{d}%' },
              itemStyle: { borderColor: COLORS.surface, borderWidth: 2 },
              data: tiers.map((t, i) => ({ name: t.subscription_tier, value: t.revenue_share_pct, itemStyle: dimStyle(state.tiers, t.subscription_tier, PALETTE[i]) })),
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
          why="Where the recurring revenue sits. Click a bar to filter the dashboard to that country; the tooltip also shows revenue share and paid share."
          raw={data.mrr_by_country}
          rows={countries}
          supports={['country']}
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
              series: [{ type: 'bar', barWidth: 14, data: sorted.map((c) => ({ value: c.total_mrr, itemStyle: dimStyle(state.countries, c.country_code, COLORS.accent) })) }],
            };
          }}
        />
        <ChartCard
          title="Cohort retention"
          why="Share of each signup cohort still subscribed after 30 days to two years. Blank cells are windows the cohort is too young to have reached."
          raw={data.cohort_retention}
          height={290}
          build={() => retentionHeatmap(data.cohort_retention!, data.headline_numbers?.data_end)}
        />
        <Panel title="Monthly churn leaderboard" supports={['dateRange']} why="The last 12 months ranked by cancellations, with the revenue each cancellation took with it. Click a column header to re-sort.">
          {churn.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted">{data.monthly_churn ? 'No data for current filter selection' : 'Data not available'}</p>
          ) : (
            <SortableTable
              caption="Monthly churn, last 12 months"
              columns={[
                { key: 'year_month', label: 'Month' },
                { key: 'churn_count', label: 'Churned', align: 'right' },
                { key: 'revenue_lost', label: 'MRR lost', format: 'currency', align: 'right' },
              ]}
              rows={churn}
              defaultSort={{ key: 'churn_count', dir: 'desc' }}
            />
          )}
        </Panel>
      </div>
    </TabShell>
  );
}
