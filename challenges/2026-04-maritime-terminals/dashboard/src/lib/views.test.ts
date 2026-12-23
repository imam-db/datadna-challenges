import raw from '../generated/data.json';
import { compact, nameMargin } from './compact';
import { PANELS, extent, gapOf, lineup } from './lineup';
import { nameAt } from './linked';
import type { DashboardData } from './types';
import * as v from './views';

const data = raw as unknown as DashboardData;
type Obj = Record<string, any>;
const builders = { gapHistogram: v.gapHistogram, terminalRange: v.terminalRange, repeatScatter: v.repeatScatter, effects: v.effects, outsideChance: v.outsideChance, durationShape: v.durationShape, weeks2021: v.weeks2021, yearVolume: v.yearVolume, hubEffects: v.hubEffects, monthHours: v.monthHours };
const views = Object.entries(builders).map(([name, f]) => [name, f(data)] as const);
const real = data.terminals.terminals.map((t) => t.hours);
const { shuffled } = data.terminals;

describe('views', () => {
  it.each(views)('%s has rows as wide as its columns and no empty numbers', (_n, view) => {
    expect(view.table.rows.length).toBeGreaterThan(0);
    for (const r of view.table.rows) {
      expect(r).toHaveLength(view.table.columns.length);
      expect(r.some((c) => typeof c === 'number' && !Number.isFinite(c))).toBe(false);
    }
  });

  it.each(views)('%s keeps its option unchanged when narrowed for a phone', (_n, view) => {
    const before = JSON.stringify(view.option);
    compact(view.option, 300);
    nameMargin(view.option);
    expect(JSON.stringify(view.option)).toBe(before);
  });

  it('uses no judgement colours: nothing here is good or bad (ADR 0010)', () => {
    for (const [, view] of views) expect(JSON.stringify(view.option)).not.toMatch(/#39ff8f|#ff6b6b|#ffb74d/i);
  });

  it('marks every terminal once in both linked charts, at the dot that carries its numbers', () => {
    for (const view of [v.terminalRange(data), v.repeatScatter(data)]) {
      expect(new Set(view.marks!.map((m) => m.name)).size).toBe(50);
      for (const m of view.marks!) {
        const t = data.terminals.terminals.find((x) => x.terminal === m.name)!;
        const dot = (view.option as Obj).series[m.seriesIndex].data[m.dataIndex];
        expect([[t.movements, t.hours], [t.first, t.second]]).toContainEqual(dot.value ?? dot);
        expect(nameAt(view.marks!, m)).toBe(m.name);
      }
    }
  });

  it('marks the real gap in exactly one bar', () => {
    expect((v.gapHistogram(data).option as Obj).series[0].data.filter((b: Obj) => b.label)).toHaveLength(1);
  });

  it('marks the week of the blockage, 23 to 29 March 2021', () => {
    const rows = v.weeks2021(data).table.rows.filter((r) => r[3] === 'Yes');
    expect(rows).toHaveLength(1);
    expect(rows[0].slice(0, 2)).toEqual(['23 Mar', data.suez.windows.blockage.movements]);
  });
});

describe('find the real ranking', () => {
  const rounds = Array.from({ length: 12 }, (_, i) => lineup(real, shuffled, i));
  const sorted = real.map(Math.round).sort((a, b) => a - b);

  it('shows six panels with the real ranking exactly once', () => {
    for (const r of rounds) {
      expect(r.panels).toHaveLength(PANELS);
      expect(r.panels.filter((p) => JSON.stringify(p) === JSON.stringify(sorted))).toHaveLength(1);
      expect(r.panels[r.real]).toEqual(sorted);
      expect(new Set(r.panels.map((p) => JSON.stringify(p))).size).toBe(PANELS);
    }
  });

  it('moves the real one and changes the shuffles between rounds', () => {
    for (let i = 1; i < rounds.length; i++) {
      expect(rounds[i].real).not.toBe(rounds[i - 1].real);
      expect(rounds[i].panels).not.toEqual(rounds[i - 1].panels);
    }
    expect(new Set(rounds.map((r) => r.real)).size).toBe(PANELS);
  });

  it('gives nothing away: whole hours, 50 dots and one scale for all panels', () => {
    const [lo, hi] = extent(real, shuffled);
    for (const p of rounds.flatMap((r) => r.panels)) {
      expect(p).toHaveLength(50);
      expect(p.every((x, i) => Number.isInteger(x) && x >= lo && x <= hi && (i === 0 || x >= p[i - 1]))).toBe(true);
      expect(gapOf(p)).toBeGreaterThan(0);
    }
  });
});
