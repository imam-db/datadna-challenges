import { ChartCard, Panel } from '../components/ChartCard';
import { KpiTile } from '../components/KpiTile';
import { TabShell } from '../components/TabShell';
import { SortableTable } from '../components/SortableTable';
import { useData, useFilters } from '../store';
import { applyFilters, type Row } from '../lib/filters';
import { fraudShareInHours, indexAgainst } from '../lib/shape';
import { COLORS } from '../charts/echarts';
import { GRID, dimStyle, tipRows } from '../charts/common';
import { formatPercent } from '../lib/formatters';

const n = (v: unknown) => (typeof v === 'number' ? v : 0);

const FLAG_LABEL: Record<string, string> = {
  red_flag_night_heavy: 'More than half of sessions between 3:00 and 5:59 AM',
  red_flag_high_vol_low_skip: 'High volume with a very low skip rate',
  red_flag_single_country_high_vol: 'High volume from a single country',
};

export function FraudTab() {
  const data = useData();
  const { state, actions } = useFilters();
  const behavior = data.fraud_behavior_comparison ?? [];
  const hourly = data.hourly_fraud ?? [];
  const byCountry = [...(data.fraud_by_country ?? [])].sort((a, b) => n(a.fraud_rate) - n(b.fraud_rate));
  const byTier = applyFilters(data.fraud_by_tier, state, ['tier']);
  const byAge = (data.fraud_by_age ?? []) as Row[];
  const devices = [...(data.device_fraud ?? [])].sort((a, b) => n(a.fraud_pct) - n(b.fraud_pct));
  const impact = data.fraud_impact;
  const night = fraudShareInHours(hourly, 3, 5);
  const flags = (data.red_flag_summary ?? []).map((r) => ({ ...r, flag: FLAG_LABEL[String(r.flag)] ?? String(r.flag) }));
  const nightRule = (data.red_flag_summary ?? []).find((r) => r.flag === 'red_flag_night_heavy');

  const rateBars = (rows: Row[], key: string) => ({
    grid: { ...GRID, top: 20 },
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: (v: number) => `${v.toFixed(1)}%` },
    xAxis: { type: 'category', data: rows.map((r) => String(r[key])), axisLabel: { interval: 0 } },
    yAxis: { type: 'value', min: 0, max: 100, axisLabel: { formatter: '{value}%' } },
    series: [{ type: 'bar', barWidth: 28, data: rows.map((r) => n(r.fraud_rate)), itemStyle: { color: COLORS.bad }, label: { show: true, position: 'top', color: COLORS.body, formatter: (p: { value: number }) => `${p.value.toFixed(0)}%` } }],
  });

  const metrics: [string, string][] = [
    ['Sessions / user', 'sessions_per_user'], ['Avg duration', 'avg_duration'], ['Median duration', 'median_duration'],
    ['Skip rate', 'skip_rate'], ['Discovery rate', 'discovery_rate'],
  ];
  const real = behavior.find((r) => r.is_fraud_cluster === false);
  const fraud = behavior.find((r) => r.is_fraud_cluster === true);

  return (
    <TabShell tab="fraud">
      <div className="grid gap-3 xl:grid-cols-3">
        <ChartCard
          title="Fraud vs non-fraud behaviour"
          why="Fraud-flagged accounts listen far more, for far shorter, and almost never skip or discover anything new: the pattern of automated streaming. Bars are indexed so non-fraud users = 100."
          raw={data.fraud_behavior_comparison}
          rows={real && fraud ? [real, fraud] : []}
          height={270}
          build={() => ({
            grid: { ...GRID, top: 36 },
            legend: { top: 0, left: 0 },
            tooltip: {
              trigger: 'axis', axisPointer: { type: 'shadow' },
              formatter: (ps: { dataIndex: number }[]) => {
                const [label, key] = metrics[ps[0].dataIndex];
                const f = (r: Row | undefined) => n(r?.[key]).toFixed(key.includes('rate') ? 3 : 1);
                return tipRows(label, [['Non-fraud', f(real)], ['Fraud-flagged', f(fraud)]]);
              },
            },
            xAxis: { type: 'category', data: metrics.map((m) => m[0]), axisLabel: { interval: 0 } },
            yAxis: { type: 'value', axisLabel: { formatter: '{value}' } },
            series: [
              { name: 'Non-fraud', type: 'bar', data: metrics.map(() => 100), itemStyle: { color: COLORS.slate } },
              { name: 'Fraud-flagged', type: 'bar', data: metrics.map(([, k]) => Math.round(indexAgainst(n(real?.[k]), n(fraud?.[k])))), itemStyle: { color: COLORS.bad } },
            ],
          })}
        />
        <ChartCard
          title="Fraud share by country"
          why="Fraud is high everywhere, with Japan and Sweden the most elevated. Click a bar to filter the dashboard to that country."
          raw={data.fraud_by_country}
          rows={byCountry}
          supports={['country']}
          height={270}
          onClick={(p) => {
            const c = byCountry.find((r) => r.country_name === p.name);
            if (c) actions.toggleCountry(String(c.country_code));
          }}
          build={() => ({
            grid: { ...GRID, top: 8 },
            tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: (v: number) => `${v.toFixed(1)}%` },
            xAxis: { type: 'value', min: 0, max: 100, axisLabel: { formatter: '{value}%' } },
            yAxis: { type: 'category', data: byCountry.map((r) => String(r.country_name)) },
            series: [{ type: 'bar', barWidth: 12, data: byCountry.map((r) => ({ value: n(r.fraud_rate), itemStyle: dimStyle(state.countries, String(r.country_code), COLORS.bad) })) }],
          })}
        />
        <ChartCard
          title="Device fraud risk"
          why="Smart speakers and smart TVs are the riskiest devices, most likely because they have the fewest user-input checks."
          raw={data.device_fraud}
          height={270}
          build={() => ({
            grid: { ...GRID, top: 8 },
            tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: (v: number) => `${v.toFixed(1)}%` },
            xAxis: { type: 'value', min: 0, max: 100, axisLabel: { formatter: '{value}%' } },
            yAxis: { type: 'category', data: devices.map((r) => String(r.device_type)) },
            series: [{ type: 'bar', barWidth: 16, data: devices.map((r) => n(r.fraud_pct)), itemStyle: { color: COLORS.bad } }],
          })}
        />
      </div>

      <div className="mt-3">
        <ChartCard
          title="Fraud share of sessions by hour"
          why="Share of each hour's sessions that come from fraud-flagged accounts. Overnight hours are almost entirely fraud, which is the clearest fingerprint in the data."
          raw={data.hourly_fraud}
          height={120}
          build={() => ({
            grid: { left: 8, right: 8, top: 4, bottom: 40, containLabel: true },
            tooltip: {
              formatter: (p: { value: [number, number, number] }) => {
                const r = hourly[p.value[0]];
                return tipRows(`${r.hour}:00`, [['Fraud share', `${r.fraud_pct.toFixed(1)}%`], ['Fraud sessions', r.fraud.toLocaleString('en-US')], ['Non-fraud sessions', r.non_fraud.toLocaleString('en-US')]]);
              },
            },
            xAxis: { type: 'category', data: hourly.map((r) => String(r.hour)), splitArea: { show: false } },
            yAxis: { type: 'category', data: ['Fraud'], show: false },
            visualMap: { min: 0, max: 100, orient: 'horizontal', left: 'center', bottom: 0, itemWidth: 10, itemHeight: 140, text: ['100%', '0%'], textStyle: { color: COLORS.muted }, inRange: { color: ['#12261c', '#7a5b2a', COLORS.bad] } },
            series: [{
              type: 'heatmap', data: hourly.map((r, i) => [i, 0, r.fraud_pct]),
              label: { show: true, formatter: (p: { value: [number, number, number] }) => `${Math.round(p.value[2])}`, color: '#fff', fontSize: 10 },
              itemStyle: { borderColor: COLORS.surface, borderWidth: 2 },
            }],
          })}
        />
      </div>

      <div className="mt-3 grid gap-3 xl:grid-cols-4">
        <ChartCard
          title="Fraud rate by tier"
          why="Fraud is spread evenly across tiers, so it is not a feature of any one plan."
          raw={data.fraud_by_tier}
          rows={byTier}
          supports={['tier']}
          height={200}
          build={() => rateBars(byTier, 'subscription_tier')}
        />
        <ChartCard
          title="Fraud rate by age group"
          why="Fraud is also spread evenly across age groups, which suggests the flag is not just picking up one demographic."
          raw={data.fraud_by_age}
          height={200}
          build={() => rateBars(byAge, 'age_group')}
        />
        <Panel title="Revenue at risk" supports={[]} why="Fraud-flagged users still pay real subscription dollars and generate most session revenue. Removing them cleans up the numbers but halves MRR.">
          <div className="grid grid-cols-1 gap-2">
            <KpiTile label="Session revenue share" value={impact?.fraud_session_revenue_pct} format="percent100" tone="bad" />
            <KpiTile label="MRR share" value={impact?.fraud_mrr_pct} format="percent100" tone="bad" />
            <KpiTile label="MRR at risk" value={impact?.fraud_current_mrr} format="currency" tone="bad" />
          </div>
        </Panel>
        <Panel title="3–6 AM heuristic" supports={[]} why="A simple rule, flagging users with over half their sessions between 3:00 and 5:59 AM, tests whether the fraud label matches visible bot behaviour.">
          {Number.isFinite(night.pct) ? (
            <div className="space-y-3 text-sm text-muted">
              <p>
                <span className="font-heading text-3xl text-bad">{night.pct.toFixed(1)}%</span>
                <br />of sessions starting between 3:00 and 5:59 AM come from fraud-flagged users ({night.fraud.toLocaleString('en-US')} of {night.total.toLocaleString('en-US')}).
              </p>
              {nightRule && (
                <p>
                  The rule catches <strong className="text-body">{String(nightRule.users_flagged)} users</strong>, of which <strong className="text-body">{String(nightRule.fraud_among_flagged)}</strong> are labelled fraud
                  {nightRule.precision_pct != null && <> ({String(nightRule.precision_pct)}% precision)</>}
                  {impact?.fraud_users ? <>, but that is only {String(nightRule.fraud_among_flagged)} of {String(impact.fraud_users)} fraud-flagged users ({formatPercent(Number(nightRule.fraud_among_flagged) / impact.fraud_users, { precision: 0 })} recall)</> : null}.
                </p>
              )}
            </div>
          ) : (
            <p className="py-10 text-center text-sm text-muted">Data not available</p>
          )}
        </Panel>
      </div>

      <div className="mt-3 grid gap-3 xl:grid-cols-2">
        <Panel title="Red-flag rules (aggregate)" supports={[]} why="How many users each rule flags and how many of those are labelled fraud. Per-user rows are not shown; only these aggregates.">
          {flags.length ? (
            <SortableTable
              caption="Red-flag rules"
              columns={[
                { key: 'flag', label: 'Rule' },
                { key: 'users_flagged', label: 'Users flagged', align: 'right' },
                { key: 'fraud_among_flagged', label: 'Fraud-labelled', align: 'right' },
                { key: 'precision_pct', label: 'Precision', format: 'percent100', align: 'right' },
              ]}
              rows={flags}
            />
          ) : (
            <p className="py-6 text-center text-sm text-muted">Data not available</p>
          )}
        </Panel>
        <Panel title="Data quality" why="Missing values found while checking the source tables. Everything else passed the integrity checks described in the findings.">
          {data.null_report ? (
            <ul className="space-y-1 text-xs text-muted">
              {Object.entries(data.null_report).flatMap(([table, cols]) =>
                Object.entries(cols).map(([col, count]) => (
                  <li key={`${table}.${col}`}>
                    <span className="font-mono text-body">{table}.{col}</span>: {count.toLocaleString('en-US')} missing
                    {data.table_shapes?.[table] && <> of {data.table_shapes[table].rows.toLocaleString('en-US')} rows</>}
                  </li>
                )),
              )}
            </ul>
          ) : (
            <p className="py-6 text-center text-sm text-muted">Data not available</p>
          )}
        </Panel>
      </div>
    </TabShell>
  );
}
