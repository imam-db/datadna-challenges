import { useMemo, useState } from 'react';
import { extent, gapOf, lineup } from '../lib/lineup';
import type { DashboardData } from '../lib/types';

const W = 220, H = 120, PAD = 8;

function Dots({ panel, lo, hi, mean, highlight }: { panel: number[]; lo: number; hi: number; mean: number; highlight: boolean }) {
  const x = (i: number) => PAD + (i / (panel.length - 1)) * (W - 2 * PAD);
  const y = (v: number) => H - PAD - ((v - lo) / (hi - lo)) * (H - 2 * PAD);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block w-full" aria-hidden="true">
      <line x1={PAD} x2={W - PAD} y1={y(mean)} y2={y(mean)} stroke="#7c8794" strokeDasharray="4 3" />
      {panel.map((v, i) => <circle key={i} cx={x(i)} cy={y(v)} r={2.4} fill={highlight ? '#4fc3f7' : '#90a4ae'} />)}
    </svg>
  );
}

/** Six rankings, one of them real: the reader picks before the page tells. */
export function LineupCard({ data, mean, asBig }: { data: DashboardData['terminals']; mean: number; asBig: number }) {
  const real = useMemo(() => data.terminals.map((t) => t.hours), [data]);
  const { shuffled } = data;
  const [round, setRound] = useState(0);
  const [pick, setPick] = useState<number | null>(null);
  const { panels, real: at } = useMemo(() => lineup(real, shuffled, round), [real, shuffled, round]);
  const [lo, hi] = useMemo(() => extent(real, shuffled), [real, shuffled]);
  const done = pick !== null;
  const name = (i: number) => String.fromCharCode(65 + i);

  return (
    <section className="rounded-xl border border-line bg-surface p-4 md:p-5" aria-labelledby="lineup" data-testid="lineup">
      <h3 id="lineup" className="font-heading text-2xl leading-tight text-body">Which of these six is the real ranking?</h3>
      <p className="mt-1 max-w-4xl text-sm leading-relaxed text-muted">
        Each dot is a terminal’s average duration, fastest to slowest; the dashed line is the overall average, {Math.round(mean)} hours. One panel is the real data.
        In the other five the same 15,000 durations were dealt out to the terminals at random. If some terminals were true bottlenecks, the real one would stand out.
      </p>
      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {panels.map((p, i) => {
          const isReal = done && i === at;
          const border = isReal ? 'border-[#4fc3f7]' : done && i === pick ? 'border-body' : 'border-line';
          return (
            <button
              key={i} type="button" disabled={done} aria-pressed={i === pick} onClick={() => setPick(i)} aria-label={`Panel ${name(i)}${isReal ? ', the real data' : ''}`}
              className={`rounded-lg border bg-background p-2 text-left ${border} ${done ? '' : 'cursor-pointer hover:border-accent'}`}
            >
              <span className="flex justify-between gap-2 text-xs">
                <span className="font-medium text-body">{name(i)}</span>
                {done && <span className={isReal ? 'text-[#4fc3f7]' : 'text-muted'}>{isReal ? 'Real' : 'Shuffled'}, {gapOf(p)} h apart</span>}
              </span>
              <Dots panel={p} lo={lo} hi={hi} mean={mean} highlight={isReal} />
            </button>
          );
        })}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
        <p className="max-w-3xl text-sm leading-relaxed text-body" aria-live="polite">
          {!done && 'Pick a panel.'}
          {done && `${pick === at ? `Yes, ${name(at)} is the real one. One guess in six gets there by luck.` : `The real one is ${name(at)}, not ${name(pick)}.`} Its slowest and fastest terminals are no further apart than in most shuffles: ${Math.round(asBig)} in 100 have a gap at least as wide.`}
        </p>
        {done && (
          <button type="button" onClick={() => { setRound(round + 1); setPick(null); }} className="rounded border border-line px-3 py-1.5 text-sm text-accent hover:border-accent">
            Try with new shuffles
          </button>
        )}
      </div>
    </section>
  );
}
