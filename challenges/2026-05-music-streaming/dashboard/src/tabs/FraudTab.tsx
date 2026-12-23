import { ChartCard, Panel } from '../components/ChartCard';
import { KpiTile } from '../components/KpiTile';
import { TabShell } from '../components/TabShell';
import { MoreDetail } from '../components/MoreDetail';
import { SortableTable } from '../components/SortableTable';
import { useData, useFilters } from '../store';
import { applyFilters, type FilterDimension, type Row } from '../lib/filters';
import { selectionFrom } from '../lib/cubes';
import { deviceFraud, fraudRates, hourlyFraud } from '../lib/views';
import { fraudShareInHours, indexAgainst } from '../lib/shape';
import { COLORS } from '../charts/echarts';
import { GRID, dimStyle, pctValue, tipRows } from '../charts/common';
import { formatCurrency, formatPercent } from '../lib/formatters';
import type { Mark } from '../lib/linked';
import { artistLeakSummary, artistLeakage, flaggedShareOf, trackLeakage } from '../lib/leakage';

const n = (v: unknown) => (typeof v === 'number' ? v : 0);
/** An artist pointed at in the other card: both parts of the bar get an outline, so flagged stays red. */
const LINKED = { itemStyle: { borderColor: COLORS.body, borderWidth: 1.5 } };
const wideScreen = () => typeof window === 'undefined' || typeof window.matchMedia !== 'function' || window.matchMedia('(min-width: 768px)').matches;

// Thresholds as set in analysis/scripts/05_fraud_risk.py.
const FLAG_LABEL: Record<string, string> = {
  red_flag_night_heavy: 'More than half of sessions between 3:00 and 5:59 AM',
  red_flag_high_vol_low_skip: 'More than 500 sessions with a skip rate under 5%',
  red_flag_single_country_high_vol: 'More than 300 sessions, all from one country',
};

export function FraudTab() {
  const data = useData();
  const { state, actions } = useFilters();
  const behavior = data.fraud_behavior_comparison ?? [];
  // Filter cubes (ADR 0005); the fixed tables when the data has none.
  const sel = selectionFrom(state, data);
  const hourlyV = hourlyFraud(data, sel);
  const users: FilterDimension[] | undefined = hourlyV ? ['country', 'tier'] : undefined;
  const hourly = hourlyV ?? data.hourly_fraud ?? [];
  const byCountry = [...(fraudRates(data, sel, 'c') ?? data.fraud_by_country ?? [])].sort((a, b) => n(a.fraud_rate) - n(b.fraud_rate));
  const byTier = fraudRates(data, sel, 't') ?? applyFilters(data.fraud_by_tier, state, ['tier']);
  const byAge = fraudRates(data, sel, 'age') ?? ((data.fraud_by_age ?? []) as Row[]);
  const devices = [...(deviceFraud(data, sel) ?? data.device_fraud ?? [])].sort((a, b) => n(a.fraud_pct) - n(b.fraud_pct));
  const impact = data.fraud_impact;
  // The rule panel describes the whole dataset, like the rule counts beside it.
  const night = fraudShareInHours(data.hourly_fraud ?? [], 3, 5);
  const allFlags: Row[] = (data.red_flag_summary ?? []).map((r) => ({ ...r, flag: FLAG_LABEL[String(r.flag)] ?? String(r.flag) }));
  const flags = allFlags.filter((r) => n(r.users_flagged) > 0);
  const emptyFlags = allFlags.filter((r) => n(r.users_flagged) === 0);
  const nightRule = (data.red_flag_summary ?? []).find((r) => r.flag === 'red_flag_night_heavy');
  // Royalty leakage (spec 2026-05-non-fraud-view): top tracks split into flagged and other plays.
  const leaks = trackLeakage(data.track_performance, data.non_fraud?.track_performance, 15);
  const leaksShown = [...leaks].reverse(); // most-played at the top of a horizontal bar chart
  const top20Share = flaggedShareOf(trackLeakage(data.track_performance, data.non_fraud?.track_performance, 20));
  // The same split by artist, on session revenue (the royalty base), for every artist.
  const artistLeaks = artistLeakage(data.artist_performance, data.non_fraud?.artist_performance);
  const artistSummary = artistLeakSummary(artistLeaks, 20);
  const artistsShown = artistLeaks.slice(0, 15).reverse();
  // The two cards show the same artists: pointing at a track marks its artist, and the other way round.
  const bothParts = (name: string, axis: string, dataIndex: number): Mark[] => [0, 1].map((seriesIndex) => ({ name, axis, seriesIndex, dataIndex }));
  const trackMarks = leaksShown.flatMap((l, i) => bothParts(l.artist, l.title, i));
  const artistMarks = artistsShown.flatMap((l, i) => bothParts(l.artist, l.artist, i));
  const allSessions = data.headline_numbers?.total_sessions;
  const otherSessions = data.non_fraud?.headline_numbers?.total_sessions;
  const overallShare = allSessions && otherSessions != null ? (1 - otherSessions / allSessions) * 100 : null;

  const rateBars = (rows: Row[], key: string) => ({
    grid: { ...GRID, top: 20 },
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: (v: number) => `${v.toFixed(1)}%` },
    xAxis: { type: 'category', data: rows.map((r) => String(r[key])), axisLabel: { interval: 0, fontSize: 11 } },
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
          title="Flagged accounts listen like machines: many short sessions, few skips" headline
          why="Flagged accounts against the rest (100). They have many more, much shorter sessions and rarely skip or find new artists, the pattern expected from automated streaming."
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
            xAxis: { type: 'category', data: metrics.map((m) => m[0]), axisLabel: { interval: 0, width: 58, overflow: 'break', lineHeight: 13, fontSize: 11 } },
            yAxis: { type: 'value', axisLabel: { formatter: '{value}' } },
            series: [
              { name: 'Non-fraud', type: 'bar', data: metrics.map(() => 100), itemStyle: { color: COLORS.slate } },
              { name: 'Fraud-flagged', type: 'bar', data: metrics.map(([, k]) => Math.round(indexAgainst(n(real?.[k]), n(fraud?.[k])))), itemStyle: { color: COLORS.bad } },
            ],
          })}
        />
        <ChartCard
          title="Japan and Sweden have the highest share of flagged users" headline
          why="Share of users flagged in each market. Click a bar to filter the dashboard to that market."
          raw={data.fraud_by_country}
          rows={byCountry}
          supports={users ?? ['country']}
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
          title="Smart speakers and smart TVs carry the most flagged sessions" headline
          why="Share of sessions from flagged accounts, by device."
          raw={data.device_fraud}
          rows={devices}
          supports={users}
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

      <div className="mt-3 grid gap-3 xl:grid-cols-2">
        <ChartCard
          title="The biggest hits are played almost only by flagged accounts" headline
          why="Royalties are paid per play. For the 15 most-played tracks, plays from fraud-flagged accounts against plays from other users. Most of the biggest hits' royalties go to flagged listening."
          raw={data.non_fraud?.track_performance}
          rows={leaks}
          marks={trackMarks}
          supports={[]}
          height={400}
          note={
            top20Share != null && overallShare != null ? (
              <>
                Flagged accounts make up <span className="text-bad">{formatPercent(top20Share, { inputRange: '0-100', precision: 1 })}</span> of the plays of the top 20 tracks, against {formatPercent(overallShare, { inputRange: '0-100', precision: 1 })} of all plays. Point at a track to find its artist in the other chart.
              </>
            ) : undefined
          }
          build={() => ({
            grid: { ...GRID, top: 32, right: 48 },
            legend: { top: 0, left: 0 },
            tooltip: {
              trigger: 'axis', axisPointer: { type: 'shadow' },
              formatter: (ps: { dataIndex: number }[]) => {
                const l = leaksShown[ps[0].dataIndex];
                return tipRows(`${l.title} · ${l.artist}`, [
                  ['Plays', l.plays.toLocaleString('en-US')],
                  ['From flagged accounts', `${l.flaggedPlays.toLocaleString('en-US')} (${l.flaggedPct.toFixed(1)}%)`],
                  ['From other users', l.otherPlays.toLocaleString('en-US')],
                  ['Listeners, all users', l.listeners.toLocaleString('en-US')],
                ]);
              },
            },
            xAxis: { type: 'value', axisLabel: { formatter: (v: number) => v.toLocaleString('en-US') } },
            yAxis: { type: 'category', data: leaksShown.map((l) => l.title), triggerEvent: true, axisLabel: { width: 180, overflow: 'truncate' } },
            series: [
              { name: 'From flagged accounts', type: 'bar', stack: 'plays', emphasis: LINKED, barWidth: 14, data: leaksShown.map((l) => l.flaggedPlays), itemStyle: { color: COLORS.bad } },
              {
                name: 'From other users', type: 'bar', stack: 'plays', emphasis: LINKED, data: leaksShown.map((l) => l.otherPlays), itemStyle: { color: COLORS.slate },
                label: { show: true, position: 'right', color: COLORS.muted, fontSize: 10, formatter: (p: { dataIndex: number }) => `${Math.round(leaksShown[p.dataIndex].flaggedPct)}%` },
              },
            ],
          })}
        />
        <ChartCard
          title="Flagged accounts bring most of the top artists' revenue" headline
          why="The 15 highest-earning artists, their session revenue split into revenue from fraud-flagged accounts and from other users. Royalties are paid out of this revenue; the data has no royalty rate, so the card shows revenue, not payouts. The note counts every artist, not only these 15."
          raw={data.non_fraud?.artist_performance}
          rows={artistsShown}
          marks={artistMarks}
          supports={[]}
          height={400}
          note={
            artistSummary.topShare != null && artistSummary.allShare != null ? (
              <>
                Flagged accounts bring <span className="text-bad">{formatPercent(artistSummary.topShare, { inputRange: '0-100', precision: 1 })}</span> of the revenue of the {artistSummary.top} highest-earning artists, against {formatPercent(artistSummary.allShare, { inputRange: '0-100', precision: 1 })} of all revenue. {artistSummary.overHalf} of {artistSummary.artists} artists get more than half their revenue from flagged accounts, {artistSummary.overNinety} more than 90%. Point at an artist to find their tracks in the other chart.
              </>
            ) : undefined
          }
          build={() => ({
            grid: { ...GRID, top: 32, right: 48 },
            legend: { top: 0, left: 0 },
            tooltip: {
              trigger: 'axis', axisPointer: { type: 'shadow' },
              formatter: (ps: { dataIndex: number }[]) => {
                const l = artistsShown[ps[0].dataIndex];
                return tipRows(`${l.artist}${l.genre ? ` · ${l.genre}` : ''}`, [
                  ['Revenue', formatCurrency(l.revenue)],
                  ['From flagged accounts', `${formatCurrency(l.flaggedRevenue)} (${l.flaggedPct.toFixed(1)}%)`],
                  ['From other users', formatCurrency(l.otherRevenue)],
                  ['Plays, all users', l.plays.toLocaleString('en-US')],
                ]);
              },
            },
            xAxis: { type: 'value', axisLabel: { formatter: (v: number) => formatCurrency(v, { precision: 0 }) } },
            yAxis: { type: 'category', data: artistsShown.map((l) => l.artist), triggerEvent: true, axisLabel: { width: 150, overflow: 'truncate' } },
            series: [
              { name: 'From flagged accounts', type: 'bar', stack: 'revenue', emphasis: LINKED, barWidth: 14, data: artistsShown.map((l) => Number(l.flaggedRevenue.toFixed(2))), itemStyle: { color: COLORS.bad } },
              {
                name: 'From other users', type: 'bar', stack: 'revenue', emphasis: LINKED, data: artistsShown.map((l) => Number(l.otherRevenue.toFixed(2))), itemStyle: { color: COLORS.slate },
                label: { show: true, position: 'right', color: COLORS.muted, fontSize: 10, formatter: (p: { dataIndex: number }) => `${Math.round(artistsShown[p.dataIndex].flaggedPct)}%` },
              },
            ],
          })}
        />
      </div>

      <MoreDetail count={7} className="mt-3">
        <div className="space-y-3">
        <div>
          <ChartCard
            title="Almost every session between midnight and 6 AM is flagged" headline
            why="Share of each hour's sessions from flagged accounts."
            raw={data.hourly_fraud}
            rows={hourly}
            supports={users}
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
              yAxis: { type: 'category', data: ['Fraud share'], show: false },
              visualMap: { min: 0, max: 100, orient: 'horizontal', left: 'center', bottom: 0, itemWidth: 10, itemHeight: 140, text: ['100%', '0%'], textStyle: { color: COLORS.muted }, inRange: { color: ['#1c2326', '#7a3d3d', COLORS.bad] } },
              series: [{
                type: 'heatmap', data: hourly.map((r, i) => [i, 0, r.fraud_pct]), tooltip: { valueFormatter: pctValue },
                // 24 cells do not leave room for labels on a phone; the colour scale and tooltip still carry the value.
                label: { show: wideScreen(), formatter: (p: { value: [number, number, number] }) => `${Math.round(p.value[2])}`, color: '#fff', fontSize: 10 },
                itemStyle: { borderColor: COLORS.surface, borderWidth: 2 },
              }],
            })}
          />
        </div>
        <div className="grid gap-3 xl:grid-cols-4">
          <ChartCard
            title="About half the users in every tier are flagged" headline
            why="Share of users flagged in each tier."
            raw={data.fraud_by_tier}
            rows={byTier}
            supports={users ?? ['tier']}
            height={200}
            build={() => rateBars(byTier, 'subscription_tier')}
          />
          <ChartCard
            title="Every age group is 43% to 53% flagged" headline
            why="Share of users flagged in each age group."
            raw={data.fraud_by_age}
            rows={byAge}
            supports={users}
            height={200}
            build={() => rateBars(byAge, 'age_group')}
          />
          <Panel title="Flagged users bring half of MRR" headline supports={[]} why="Flagged users pay real subscriptions and bring most session revenue. Taking them out would halve MRR.">
            <div className="grid grid-cols-1 gap-2">
              <KpiTile label="Session revenue share" value={impact?.fraud_session_revenue_pct} format="percent100" tone="bad" />
              <KpiTile label="MRR share" value={impact?.fraud_mrr_pct} format="percent100" tone="bad" />
              <KpiTile label="MRR from flagged users" value={impact?.fraud_current_mrr} format="currency0" tone="bad" />
            </div>
          </Panel>
          <Panel title="Night-time rule" supports={[]} why="A simple rule, flagging users with over half their sessions between 3:00 and 5:59 AM, tests whether the fraud flag matches the most obvious automated behaviour.">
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
        <div className="grid gap-3 xl:grid-cols-2">
          <Panel title="Fraud rules" supports={[]} why="How many users each rule flags and how many of those carry the fraud flag. Only totals are shown, no user rows.">
            {flags.length ? (
              <SortableTable
                caption="Fraud rules"
                columns={[
                  { key: 'flag', label: 'Rule' },
                  { key: 'users_flagged', label: 'Users flagged', align: 'right' },
                  { key: 'fraud_among_flagged', label: 'Already flagged', align: 'right' },
                  { key: 'precision_pct', label: 'Precision', format: 'percent100', align: 'right' },
                ]}
                rows={flags}
              />
            ) : null}
            {emptyFlags.length > 0 && (
              <p className="mt-2 text-[11px] leading-relaxed text-muted">
                {emptyFlags.length === 1 ? 'One other rule flags' : `${emptyFlags.length} other rules flag`} no users at these thresholds, so {emptyFlags.length === 1 ? 'it is' : 'they are'} not in the table:{' '}
                {emptyFlags.map((r) => String(r.flag).toLowerCase()).join('; ')}.
              </p>
            )}
            {allFlags.length === 0 && (
              <p className="py-6 text-center text-sm text-muted">Data not available</p>
            )}
          </Panel>
          <Panel title="Data quality" why="Missing values found while checking the source tables. Everything else passed the checks listed in the findings.">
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
        </div>
      </MoreDetail>
    </TabShell>
  );
}
