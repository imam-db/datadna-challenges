import { ChartCard, Panel } from '../components/ChartCard';
import { TabShell } from '../components/TabShell';
import { SortableTable } from '../components/SortableTable';
import { useData, useFilters } from '../store';
import { applyFilters, type Row } from '../lib/filters';
import { selectionFrom } from '../lib/cubes';
import { genreRows } from '../lib/views';
import { aggregatePlaylists, overindexRows, topN } from '../lib/shape';
import { COLORS } from '../charts/echarts';
import { GRID, fmtCompact, tipRows } from '../charts/common';
import { formatCurrency, formatPercent } from '../lib/formatters';

const n = (v: unknown) => (typeof v === 'number' ? v : 0);

function Leaderboard({ title, why, rows, columns }: { title: string; why: string; rows: Row[] | undefined; columns: Parameters<typeof SortableTable>[0]['columns'] }) {
  return (
    <Panel title={title} why={why} supports={[]}>
      {!rows || rows.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted">Data not available</p>
      ) : (
        <SortableTable caption={title} columns={columns} rows={topN(rows, 'plays', 20)} defaultSort={{ key: 'plays', dir: 'desc' }} />
      )}
    </Panel>
  );
}

export function ContentTab() {
  const data = useData();
  const { state, actions } = useFilters();
  const genreV = genreRows(data, selectionFrom(state, data));
  const genres = [...(genreV ?? data.genre_performance ?? [])].sort((a, b) => n(a.plays) - n(b.plays));
  const algo = data.algo_vs_nonalgo ?? [];
  const cells = applyFilters(overindexRows(data.genre_country_overindex, data.engagement_by_country), state, ['country']);
  const playlists = aggregatePlaylists(data.playlist_performance);
  const years = data.track_release_year_perf ?? [];

  const countryNames = [...new Set(cells.map((c) => c.country_name))];
  const genreNames = [...new Set(cells.map((c) => c.genre))];

  return (
    <TabShell tab="content">
      <div className="grid gap-3 xl:grid-cols-2">
        <Leaderboard
          title="Top 20 artists"
          why="Most-played artists. Compare plays with listeners: some artists reach many people, others are played again and again by a few."
          rows={data.artist_performance}
          columns={[
            { key: 'artist_name', label: 'Artist' },
            { key: 'genre', label: 'Genre' },
            { key: 'plays', label: 'Plays', align: 'right' },
            { key: 'unique_listeners', label: 'Listeners', align: 'right' },
            { key: 'total_revenue', label: 'Revenue', format: 'currency', align: 'right' },
            { key: 'skip_rate', label: 'Skip', format: 'percent', align: 'right' },
          ]}
        />
        <Leaderboard
          title="Top 20 tracks"
          why="Most-played tracks. With all users, several have thousands of plays from a few dozen listeners, almost all from fraud-flagged accounts. Switch fraud-flagged users to Exclude to see what other users play, or see the royalty leakage chart on the Fraud tab."
          rows={data.track_performance}
          columns={[
            { key: 'title', label: 'Track' },
            { key: 'artist_name', label: 'Artist' },
            { key: 'plays', label: 'Plays', align: 'right' },
            { key: 'unique_listeners', label: 'Listeners', align: 'right' },
            { key: 'total_revenue', label: 'Revenue', format: 'currency', align: 'right' },
            { key: 'skip_rate', label: 'Skip', format: 'percent', align: 'right' },
          ]}
        />
      </div>

      <div className="mt-3 grid gap-3 xl:grid-cols-3">
        <ChartCard
          title="Genre performance"
          why="Plays by genre. Genre is not one of the filters."
          raw={data.genre_performance}
          rows={genres}
          supports={genreV ? ['country', 'tier'] : undefined}
          height={280}
          build={() => ({
            grid: { ...GRID, top: 8 },
            tooltip: {
              trigger: 'axis', axisPointer: { type: 'shadow' },
              formatter: (ps: { dataIndex: number }[]) => {
                const g = genres[ps[0].dataIndex];
                return tipRows(String(g.genre), [
                  ['Plays', n(g.plays).toLocaleString('en-US')],
                  ['Revenue', formatCurrency(n(g.total_revenue))],
                  ['Skip rate', formatPercent(g.skip_rate)],
                  ['Discovery rate', formatPercent(g.discovery_rate)],
                ]);
              },
            },
            xAxis: { type: 'value', axisLabel: { formatter: fmtCompact } },
            yAxis: { type: 'category', data: genres.map((g) => String(g.genre)) },
            series: [{ type: 'bar', barWidth: 14, data: genres.map((g) => n(g.plays)), itemStyle: { color: COLORS.accent } }],
          })}
        />
        <ChartCard
          title="Algorithmic vs non-algorithmic tracks"
          why="Recommended tracks against the rest. They are within a few percent of each other on every measure."
          raw={data.algo_vs_nonalgo}
          height={220}
          build={() => ({
            grid: { ...GRID, top: 32 },
            legend: { top: 0, left: 0 },
            tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: (v: number) => `${v.toFixed(1)}%` },
            xAxis: { type: 'category', data: ['Skip rate', 'Discovery rate'] },
            yAxis: { type: 'value', axisLabel: { formatter: '{value}%' } },
            series: algo.map((r, i) => ({
              name: String(r.label), type: 'bar', data: [n(r.skip_rate) * 100, n(r.discovery_rate) * 100],
              itemStyle: { color: i === 0 ? COLORS.slate : COLORS.accent }, label: { show: true, position: 'top', color: COLORS.body, formatter: (p: { value: number }) => `${p.value.toFixed(1)}%` },
            })),
          })}
          note={algo.map((r) => `${r.label}: ${n(r.plays_per_track).toFixed(0)} plays per track`).join(' · ')}
        />
        <ChartCard
          title="Playlists: public vs private"
          why="Public playlists get about three times the plays and five times the listeners of private ones, and are skipped slightly less."
          raw={data.playlist_performance}
          height={220}
          build={() => ({
            grid: { ...GRID, top: 32 },
            legend: { top: 0, left: 0 },
            tooltip: {
              trigger: 'axis', axisPointer: { type: 'shadow' },
              formatter: (ps: { dataIndex: number }[]) => {
                const g = playlists[ps[0].dataIndex];
                return tipRows(`${g.group} playlists (${g.playlists})`, [
                  ['Avg plays', g.avg_plays.toFixed(0)], ['Avg listeners', g.avg_listeners.toFixed(0)], ['Skip rate', formatPercent(g.avg_skip_rate)],
                ]);
              },
            },
            xAxis: { type: 'category', data: playlists.map((g) => g.group) },
            yAxis: { type: 'value' },
            series: [
              { name: 'Avg plays', type: 'bar', data: playlists.map((g) => Math.round(g.avg_plays)), itemStyle: { color: COLORS.accent } },
              { name: 'Avg listeners', type: 'bar', data: playlists.map((g) => Math.round(g.avg_listeners)), itemStyle: { color: COLORS.blue } },
            ],
          })}
        />
      </div>

      <div className="mt-3 grid gap-3 xl:grid-cols-3">
        <ChartCard
          className="xl:col-span-2"
          title="Genre × country over-index"
          why="How much more (above 1) or less (below 1) a market listens to each genre than the average. Click a cell to filter to that market."
          raw={data.genre_country_overindex}
          rows={cells}
          supports={['country']}
          height={340}
          onClick={(p) => {
            const v = p.value as [number, number, number] | undefined;
            const name = v ? countryNames[v[1]] : undefined;
            const code = cells.find((c) => c.country_name === name)?.country_code;
            if (code) actions.toggleCountry(code);
          }}
          build={() => ({
            grid: { ...GRID, top: 4, bottom: 44, left: 4 },
            tooltip: {
              formatter: (p: { value: [number, number, number] }) =>
                `${genreNames[p.value[0]]} in ${countryNames[p.value[1]]}: <b>${p.value[2].toFixed(2)}×</b> the average`,
            },
            xAxis: { type: 'category', data: genreNames, position: 'top' },
            yAxis: { type: 'category', data: countryNames, inverse: true },
            visualMap: {
              min: 0, max: 2, calculable: false, orient: 'horizontal', left: 'center', bottom: 0, itemWidth: 10, itemHeight: 140,
              text: ['2×+', '0×'], textStyle: { color: COLORS.muted },
              inRange: { color: ['#3b6ea5', '#16231c', COLORS.accent] },
            },
            series: [{
              type: 'heatmap',
              data: cells.map((c) => [genreNames.indexOf(c.genre), countryNames.indexOf(c.country_name), c.value]),
              label: { show: true, formatter: (p: { value: [number, number, number] }) => p.value[2].toFixed(1), color: '#e8e8e8', fontSize: 10 },
              itemStyle: { borderColor: COLORS.surface, borderWidth: 2 },
            }],
          })}
        />
        <ChartCard
          title="Track release year"
          why="Plays and skip rate by release year. Older tracks have had longer to collect plays; newer ones are skipped less."
          raw={data.track_release_year_perf}
          height={340}
          build={() => ({
            grid: { ...GRID, top: 32 },
            legend: { top: 0, left: 0 },
            tooltip: { trigger: 'axis' },
            xAxis: { type: 'category', data: years.map((y) => String(y.release_year)) },
            yAxis: [
              { type: 'value', axisLabel: { formatter: fmtCompact } },
              { type: 'value', axisLabel: { formatter: (v: number) => `${(v * 100).toFixed(0)}%` }, splitLine: { show: false } },
            ],
            series: [
              { name: 'Avg plays per track', type: 'line', data: years.map((y) => Math.round(n(y.avg_plays))), lineStyle: { color: COLORS.accent, width: 2 }, itemStyle: { color: COLORS.accent } },
              { name: 'Avg skip rate', type: 'line', yAxisIndex: 1, data: years.map((y) => n(y.avg_skip_rate)), lineStyle: { color: COLORS.blue, width: 2 }, itemStyle: { color: COLORS.blue } },
            ],
          })}
        />
      </div>
    </TabShell>
  );
}
