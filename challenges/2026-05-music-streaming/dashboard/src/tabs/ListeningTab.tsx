import { ChartCard, Panel } from '../components/ChartCard';
import { TabShell } from '../components/TabShell';
import { SortableTable } from '../components/SortableTable';
import { useData, useFilters } from '../store';
import { activeDimensions, applyFilters, type FilterDimension, type Row } from '../lib/filters';
import { hasCubes, selectionFrom } from '../lib/cubes';
import { engagementByTier, genreRows, hourlyRows, monthlyTrendRows, preChurn, weekdayRows } from '../lib/views';
import { indexAgainst } from '../lib/shape';
import { COLORS } from '../charts/echarts';
import { GRID, fmtCompact, tipRows, yearTick } from '../charts/common';
import { twoPanels } from '../lib/panels';
import { formatPercent } from '../lib/formatters';

const n = (v: unknown) => (typeof v === 'number' ? v : 0);

export function ListeningTab() {
  const data = useData();
  const { state } = useFilters();
  // Filter cubes (ADR 0005); the fixed tables when the data has none.
  const sel = selectionFrom(state, data);
  const hourlyV = hourlyRows(data, sel);
  const users: FilterDimension[] | undefined = hourlyV ? ['country', 'tier'] : undefined;
  const hourly = hourlyV ?? ((data.hourly_patterns ?? []) as Row[]);
  const daily = weekdayRows(data, sel) ?? ((data.daily_patterns ?? []) as Row[]);
  const trends = monthlyTrendRows(data, sel) ?? applyFilters(data.monthly_trends, state, ['dateRange']);
  const genres = [...(genreRows(data, sel) ?? data.skip_by_genre ?? [])].sort((a, b) => n(a.skip_rate) - n(b.skip_rate));
  const tiers = engagementByTier(data, sel) ?? applyFilters(data.engagement_by_tier, state, ['tier']);
  // With cubes the card follows country and tier; a selection without cancellations has nothing to compare.
  const preV = hasCubes(data) && data.cubes?.pre_churn ? preChurn(data, sel) : undefined;
  const pre = preV === undefined ? data.pre_churn_behavior : preV;

  // Computed for all users (or all without a fraud flag), so not shown under a filter.
  const ci = activeDimensions(state).length === 0 ? data.cancellation_intervals?.change_vs_before_90_180_pct : undefined;

  const sessionBar = (rows: Row[], key: string, highlight?: (r: Row) => boolean) => ({
    tooltip: {
      trigger: 'axis',
      formatter: (ps: { dataIndex: number }[]) => {
        const r = rows[ps[0].dataIndex];
        return tipRows(String(r[key]), [
          ['Session share', formatPercent(r.session_share_pct, { inputRange: '0-100' })],
          ['Avg duration', `${n(r.avg_duration).toFixed(0)} s`],
          ['Skip rate', formatPercent(r.skip_rate)],
        ]);
      },
    },
    ...twoPanels(rows.map((r) => (key === 'hour' ? String(r.hour) : String(r[key]).slice(0, 3))),
      { name: 'Share of sessions', yAxis: { axisLabel: { formatter: (v: number) => `${v}%` } }, series: [{ name: 'Session share', type: 'bar', data: rows.map((r) => ({ value: n(r.session_share_pct), itemStyle: { color: highlight?.(r) ? COLORS.warn : COLORS.accent } })) }] },
      { name: 'Skip rate', yAxis: { axisLabel: { formatter: (v: number) => `${(v * 100).toFixed(0)}%` } }, series: [{ name: 'Skip rate', type: 'line', showSymbol: false, data: rows.map((r) => n(r.skip_rate)), lineStyle: { color: COLORS.blue, width: 2 }, itemStyle: { color: COLORS.blue } }] }),
  });

  return (
    <TabShell tab="listening">
      <div className="grid gap-3 xl:grid-cols-3">
        <ChartCard
          className="xl:col-span-2"
          title="The 3–6 AM sessions come almost entirely from flagged accounts" headline
          why="Share of sessions by starting hour; the lower panel is skip rate. The highlighted block is 3–6 AM."
          raw={data.hourly_patterns}
          rows={hourly}
          supports={users}
          height={260}
          build={() => sessionBar(hourly, 'hour', (r) => n(r.hour) >= 3 && n(r.hour) <= 5)}
        />
        <ChartCard
          title="Friday to Sunday are the busiest days" headline
          why="Share of sessions by weekday; the lower panel is skip rate. Friday to Sunday each have about half again the sessions of a weekday."
          raw={data.daily_patterns}
          rows={daily}
          supports={users}
          height={260}
          build={() => sessionBar(daily, 'session_weekday')}
        />
      </div>

      <div className="mt-3 grid gap-3 xl:grid-cols-3">
        <ChartCard
          className="xl:col-span-2"
          title="Sessions grow with the user base" headline
          why="Sessions per month and average session length. Session length shows whether people listen for longer."
          raw={data.monthly_trends}
          rows={trends}
          supports={hourlyV ? ['country', 'tier', 'dateRange'] : ['dateRange']}
          height={260}
          build={() => ({
            tooltip: { trigger: 'axis' },
            ...twoPanels(trends.map((r) => String(r.year_month)),
              { name: 'Sessions a month', yAxis: { axisLabel: { formatter: fmtCompact } }, series: [{ name: 'Sessions', type: 'line', showSymbol: false, data: trends.map((r) => n(r.sessions)), lineStyle: { color: COLORS.accent, width: 2 }, itemStyle: { color: COLORS.accent } }] },
              { name: 'Average session (seconds)', yAxis: { axisLabel: { formatter: (v: number) => `${v}s` }, scale: true }, series: [{ name: 'Avg duration (s)', type: 'line', showSymbol: false, data: trends.map((r) => Math.round(n(r.avg_duration))), lineStyle: { color: COLORS.blue, width: 2 }, itemStyle: { color: COLORS.blue } }] },
              { xAxis: { axisLabel: { formatter: yearTick, interval: 0 } } }),
          })}
        />
        <ChartCard
          title="Skip rate by genre"
          why="Share of plays skipped, by genre."
          raw={data.skip_by_genre}
          rows={genres}
          supports={users}
          height={260}
          build={() => ({
            grid: { ...GRID, top: 8 },
            tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: (v: number) => formatPercent(v) },
            xAxis: { type: 'value', axisLabel: { formatter: (v: number) => `${(v * 100).toFixed(0)}%` } },
            yAxis: { type: 'category', data: genres.map((g) => String(g.genre_name)) },
            series: [{ type: 'bar', barWidth: 12, data: genres.map((g) => n(g.skip_rate)), itemStyle: { color: COLORS.accent } }],
          })}
        />
      </div>

      <div className="mt-3 grid gap-3 xl:grid-cols-2">
        <ChartCard
          title="Sessions get shorter in the 90 days before a cancellation" headline
          why="Paying users in the 90 and 180 days before they cancel a paid plan, against paying users who never cancelled (100). Only sessions on a paid tier count. Skips hardly change."
          raw={preV === null ? null : pre}
          supports={preV !== undefined ? ['country', 'tier'] : []}
          height={250}
          build={() => {
            const base = pre!.non_churned_last_90_days;
            const metrics: [string, keyof typeof base][] = [['Avg duration', 'avg_duration_sec'], ['Skip rate', 'skip_rate_pct'], ['Sessions / user', 'sessions_per_user'], ['Revenue / user', 'avg_revenue_per_user']];
            const groups: [string, string, string][] = [['0_90_days_before_churn', '0-90 days before cancelling', COLORS.bad], ['90_180_days_before_churn', '90-180 days before cancelling', COLORS.warn]];
            return {
              grid: { ...GRID, top: 36 },
              legend: { top: 0, left: 0 },
              tooltip: {
                trigger: 'axis', axisPointer: { type: 'shadow' },
                formatter: (ps: { dataIndex: number }[]) => {
                  const [label, key] = metrics[ps[0].dataIndex];
                  const row = (k: string, name: string): [string, string] => [name, `${n(pre![k][key]).toFixed(key === 'avg_revenue_per_user' ? 3 : 1)}`];
                  return tipRows(label, [...groups.map(([k, name]) => row(k, name)), row('non_churned_last_90_days', 'Never cancelled')]);
                },
              },
              xAxis: { type: 'category', data: metrics.map((m) => m[0]) },
              yAxis: { type: 'value', min: 0 },
              series: groups.map(([k, name, color]) => ({
                name, type: 'bar', barGap: '10%',
                data: metrics.map(([, key]) => Math.round(indexAgainst(n(base[key]), n(pre![k][key])))),
                itemStyle: { color },
              })),
            };
          }}
          note={
            <>
              Paying users who never cancelled a paid plan = 100.
              {ci && ` Sessions in the last 90 days are ${Math.abs(ci.value).toFixed(0)}% shorter than in the 90 before (95% CI ${Math.abs(ci.ci[1]).toFixed(0)}% to ${Math.abs(ci.ci[0]).toFixed(0)}%).`}
            </>
          }
        />
        <Panel title="Paid listeners use the service twice as much and skip half as often" headline supports={users ?? ['tier']} why="Listening by the tier each session was played on.">
          {tiers.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted">{data.engagement_by_tier ? 'No data for current filter selection' : 'Data not available'}</p>
          ) : (
            <SortableTable
              caption="Engagement by subscription tier"
              columns={[
                { key: 'subscription_tier', label: 'Tier' },
                { key: 'unique_users', label: 'Listeners', align: 'right' },
                { key: 'sessions_per_user', label: 'Sessions / user', align: 'right' },
                { key: 'hours_per_user', label: 'Hours / user', format: 'decimal', align: 'right' },
                { key: 'avg_duration', label: 'Avg duration (s)', format: 'decimal', align: 'right' },
                { key: 'skip_rate', label: 'Skip rate', format: 'percent', align: 'right' },
                { key: 'discovery_rate', label: 'Discovery', format: 'percent', align: 'right' },
              ]}
              rows={tiers}
              defaultSort={{ key: 'sessions_per_user', dir: 'desc' }}
            />
          )}
          <p className="mt-2 text-[11px] text-muted">Listeners who changed tier are counted in each tier they listened in, so the tiers add up to more than the {data.headline_numbers?.total_users ?? ''} users.</p>
        </Panel>
      </div>
    </TabShell>
  );
}
