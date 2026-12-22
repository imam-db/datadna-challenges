// Opportunity sizing (spec docs/specs/2026-05-opportunities.md): the findings' rough sizes side by side,
// with the assumptions as sliders. All results are MRR per month at this dataset's size.
import { useId, useState } from 'react';
import { ChartCard, Panel } from '../components/ChartCard';
import { TabShell } from '../components/TabShell';
import { useData, useFilters } from '../store';
import { selectionFrom } from '../lib/cubes';
import { activeDimensions } from '../lib/filters';
import { endMrr, fraudLever, marketLever, retentionLever, upgradeLever } from '../lib/opportunities';
import { monthLabel } from '../lib/periods';
import { formatCurrency } from '../lib/formatters';
import { COLORS } from '../charts/echarts';
import { GRID, tipRows } from '../charts/common';

const usd = (v: number) => formatCurrency(v, { precision: 0 });
const pct = (v: number | null) => (v == null || !Number.isFinite(v) ? '—' : `${(v * 100).toFixed(1)}%`);
const users = (v: number) => (v < 10 ? v.toFixed(1) : Math.round(v).toString());

function Slider({ label, value, min, max, step = 1, unit, onChange }: { label: string; value: number; min: number; max: number; step?: number; unit: string; onChange: (v: number) => void }) {
  const id = useId();
  return (
    <div className="mb-3">
      <label htmlFor={id} className="flex items-baseline justify-between text-xs text-muted">
        <span>{label}</span>
        <span className="font-mono text-body">{value}{unit}</span>
      </label>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-1 w-full accent-[#39ff8f]"
      />
    </div>
  );
}

function Result({ value, share, caption, tone = 'good' }: { value: number; share: number | null; caption: string; tone?: 'good' | 'bad' }) {
  return (
    <div className="mt-1 border-t border-line pt-3" data-testid="lever-result">
      <div className={`font-heading text-3xl leading-tight ${tone === 'bad' ? 'text-bad' : 'text-accent'}`}>
        {tone === 'bad' ? '−' : '+'}{usd(value)}
        <span className="ml-1 text-sm text-muted">/ month</span>
      </div>
      <div className="text-xs text-muted">{pct(share)} of MRR · {caption}</div>
    </div>
  );
}

const Facts = ({ rows }: { rows: [string, string][] }) => (
  <dl className="mb-3 grid grid-cols-[1fr_auto] gap-x-3 gap-y-1 text-xs">
    {rows.map(([k, v]) => (
      <div key={k} className="contents">
        <dt className="text-muted">{k}</dt>
        <dd className="text-right font-mono text-body">{v}</dd>
      </div>
    ))}
  </dl>
);

export function OpportunitiesTab() {
  const data = useData();
  const { state } = useFilters();
  const sel = selectionFrom(state, data);
  const [saved, setSaved] = useState(25);
  const [target, setTarget] = useState<number | null>(null);
  const [points, setPoints] = useState(5);

  const base = endMrr(data, sel);
  const r = retentionLever(data, sel, saved);
  // The monthly lever takes the share of the gap closed (default all of it); the older one a target rate.
  const u = upgradeLever(data, sel, target ?? (data.cubes?.free_lever ? 100 : 60));
  const assumption = target ?? (u?.monthly ? 100 : 60);
  const m = marketLever(data, sel, points);
  const f = fraudLever(data, sel);
  // 95% intervals behind recommendation 2: computed without filters, so not shown under one.
  const ci = activeDimensions(state).length === 0 ? data.cancellation_intervals : undefined;
  const genuine = data._population === 'genuine';
  const end = monthLabel(base.end);

  if (!r || !m || !f) {
    return (
      <TabShell tab="opportunities">
        <p className="py-10 text-center text-sm text-muted">Data not available</p>
      </TabShell>
    );
  }

  // The fraud downside is an order of magnitude larger; on the same axis the gains would be slivers,
  // so it sits in the note under the chart and in its own card.
  // Without the free_conv cube (older data) the upgrade lever cannot narrow to a market or tier:
  // with those filters on it is labelled and left out of the total, which would otherwise mix two sets of users.
  const narrowed = (state.countries.length > 0 || state.tiers.length > 0) && !!u && !u.followsFilters;
  const bars: [string, number, string][] = [
    [narrowed ? 'Upgrade (all markets)' : 'Upgrade light Free', u?.gain ?? 0, COLORS.accent],
    ['Keep cancellers', r.kept, COLORS.blue],
    ['Raise paid share', m.gain, COLORS.purple],
  ];
  const gains = bars.slice(narrowed ? 1 : 0).reduce((a, b) => a + b[1], 0);

  return (
    <TabShell tab="opportunities">
      <p className="mb-3 max-w-4xl text-xs leading-relaxed text-muted">
        Each lever starts from this dataset ({usd(base.mrr)} of MRR in {end}, {base.paying} paying users) and adds the assumption you set. The results are rough, for comparing the levers with each other; they are not forecasts.
      </p>

      <ChartCard
        title="Levers side by side"
        why="MRR per month each lever adds with the assumptions below."
        raw={data.cubes}
        rows={bars}
        supports={['country', 'tier', 'dateRange']}
        height={170}
        build={() => {
          const rows = [...bars].reverse();
          return {
            grid: { ...GRID, top: 8, right: 48 },
            tooltip: {
              trigger: 'axis', axisPointer: { type: 'shadow' },
              formatter: (ps: { dataIndex: number }[]) => {
                const [name, v] = rows[ps[0].dataIndex];
                return tipRows(name, [['MRR / month', `${v < 0 ? '−' : '+'}${usd(Math.abs(v))}`], ['Share of MRR', pct(base.mrr ? Math.abs(v) / base.mrr : null)]]);
              },
            },
            // Each bar carries its value; axis labels would collide on a phone.
            xAxis: { type: 'value', axisLabel: { show: false } },
            yAxis: { type: 'category', data: rows.map((b) => b[0]), axisLabel: { width: 130, overflow: 'truncate' } },
            series: [{
              type: 'bar', barWidth: 16, name: 'MRR / month', tooltip: { valueFormatter: (v: unknown) => (typeof v === 'number' ? `+${usd(v)}` : String(v)) },
              data: rows.map(([, v, color]) => ({ value: Math.round(v), itemStyle: { color } })),
              label: { show: true, position: 'right', color: COLORS.body, formatter: (p: { value: number }) => `+${usd(p.value)}` },
            }],
          };
        }}
        note={
          <span>
            {narrowed ? 'Retention and paid share together' : 'Together'} {`+${usd(gains)}`} a month ({pct(base.mrr ? gains / base.mrr : null)} of MRR). Removing the fraud-flagged accounts would take away{' '}
            <span className="text-bad">{usd(f.flaggedMrr)}</span>{gains > 0 ? `, ${(f.flaggedMrr / gains).toFixed(0)} times as much` : ''}.{narrowed && ' The upgrade lever covers all markets and tiers, so it is not in this total.'}
          </span>
        }
      />

      <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <Panel
          title="Upgrade light Free listeners"
          supports={u?.followsFilters ? ['country', 'tier'] : []}
          why={u?.monthly
            ? 'Users on Free now with 0–5 sessions in the last 30 days (light) upgrade less often each month than those with 6 or more. Rates come from the selected markets over the whole history, separately for users still on their first Free stretch and those back on Free after a paid plan. The result is the extra paying users after a year if light listeners closed this share of the gap, valued at the average MRR of a paying user and assuming they stay.'
            : 'Free listeners below the heaviest quarter upgrade less often than heavy ones. Each extra upgrade is valued at the average MRR of a paying user.'}
        >
          {u && u.lightFreeUsers === 0 ? (
            <p className="py-6 text-center text-sm text-muted">No light Free listeners in this selection.</p>
          ) : u ? (
            <>
              {u.monthly ? (
                <>
                  <Facts rows={[
                    ['Light Free listeners now', String(u.lightFreeUsers)],
                    ['They upgrade, per 30 days', `${u.currentPct.toFixed(1)}%`],
                    ['Heavy listeners, same mix', `${u.heavyPct.toFixed(1)}%`],
                    ['Average MRR per paying user', formatCurrency(u.avgPaid)],
                  ]} />
                  <Slider label="Gap to heavy listeners closed" value={assumption} min={0} max={100} unit="%" onChange={setTarget} />
                  <Result value={u.gain} share={u.share} caption={`about ${users(u.extraUsers)} more paying users after a year`} />
                </>
              ) : (
                <>
                  <Facts rows={[
                    ['Light Free listeners', String(u.lightFreeUsers)],
                    ['Upgrade today', `${u.currentPct.toFixed(1)}%`],
                    ['Heavy listeners upgrade', `${u.heavyPct.toFixed(1)}%`],
                    ['Average MRR per paying user', formatCurrency(u.avgPaid)],
                  ]} />
                  <Slider label="Target upgrade rate" value={Math.max(assumption, Math.ceil(u.currentPct))} min={Math.ceil(u.currentPct)} max={90} unit="%" onChange={setTarget} />
                  <Result value={u.gain} share={u.share} caption={`about ${users(u.extraUsers)} more paying users`} />
                </>
              )}
            </>
          ) : (
            <p className="py-6 text-center text-sm text-muted">Data not available</p>
          )}
        </Panel>

        <Panel
          title="Keep cancelling subscribers"
          supports={['country', 'tier', 'dateRange']}
          why={r.monthlyMrrNotBack !== null
            ? 'Paid cancellations over the 12 months to the end of the period. Most of those users upgraded again later, so a retention offer only adds MRR after a year for the ones that did not come back; the result counts only those, assuming saved users stay. Users cancelled late in the window had less time to come back, so this leans high.'
            : 'Cancellations over the 12 months to the end of the period. A retention offer that saves a share of them keeps their MRR; the result is the MRR kept after a year, assuming saved users stay.'}
        >
          <Facts rows={[
            [r.monthlyMrrNotBack !== null ? 'Paid cancellations a month' : 'Cancellations a month', r.monthlyCancellations.toFixed(1)],
            ['MRR cancelled a month', formatCurrency(r.monthlyMrrLost)],
            ...(ci ? [['Cancelled, 95% CI', ci.mrr_lost_per_month.ci.map(usd).join(' to ')] as [string, string]] : []),
            ...(r.monthlyMrrNotBack !== null
              ? [
                  ['Upgraded again later', `${r.cameBack} of ${Math.round(r.monthlyCancellations * r.months)}`] as [string, string],
                  ['MRR a month that did not come back', formatCurrency(r.monthlyMrrNotBack)] as [string, string],
                  ...(ci ? [['Not back, 95% CI', ci.mrr_not_back_per_month.ci.map(usd).join(' to ')] as [string, string]] : []),
                ]
              : []),
            ['Window', `${r.months} months to ${end}`],
          ]} />
          <Slider label="Cancellations saved" value={saved} min={0} max={50} unit="%" onChange={setSaved} />
          <Result value={r.kept} share={r.share} caption={`kept after a year${ci && saved > 0 ? ` · 95% CI ${ci.mrr_not_back_per_month.ci.map((x) => usd(x * 12 * (saved / 100))).join(' to ')}` : ''}`} />
        </Panel>

        <Panel
          title="Raise paid share in the weakest markets"
          supports={['country', 'tier', 'dateRange']}
          why="The two markets with the lowest share of paying users at the end of the period. Each extra point of paid share is valued at the average MRR of a paying user."
        >
          <Facts rows={[
            ...m.markets.map((x): [string, string] => [x.name, `${x.paidPct.toFixed(0)}% of ${x.users} pay`]),
            ['Average MRR per paying user', formatCurrency(m.avgPaid)],
          ]} />
          <Slider label="Extra points of paid share" value={points} min={0} max={15} unit=" pts" onChange={setPoints} />
          <Result value={m.gain} share={m.share} caption={`about ${users(m.extraUsers)} more paying users`} />
        </Panel>

        <Panel
          title="Fraud-flagged accounts"
          supports={['country', 'tier', 'dateRange']}
          why="MRR from fraud-flagged users at the end of the period. Removing the accounts makes every other number accurate but takes this MRR away; it is a downside to plan for, not a gain."
        >
          <Facts rows={[
            ['MRR from flagged users', formatCurrency(f.flaggedMrr)],
            ['MRR from all users', formatCurrency(f.allMrr)],
          ]} />
          {genuine && <p className="mb-3 text-[11px] text-warn">Flagged users are excluded from the other levers; this card counts them anyway.</p>}
          <Result value={f.flaggedMrr} share={f.share} caption={`all users, ${monthLabel(f.end)}`} tone="bad" />
        </Panel>
      </div>
    </TabShell>
  );
}
