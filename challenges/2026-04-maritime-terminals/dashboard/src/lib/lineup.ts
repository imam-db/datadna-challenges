// "Find the real ranking" (docs/specs/2026-04-maritime-terminals.md): six panels of 50 sorted terminal averages, one real,
// five from shuffled durations. If the real one does not stand out, neither does any terminal in it.

/** Where the real panel sits in each round. */
const PLACES = [4, 1, 5, 2, 0, 3];
export const PANELS = 6;

export interface Lineup {
  /** Sorted averages, one list a panel. */
  panels: number[][];
  real: number;
}

export function lineup(real: number[], shuffled: number[][], round: number): Lineup {
  const at = PLACES[round % PLACES.length];
  const sorted = [...real].map(Math.round).sort((a, b) => a - b);
  const first = round * (PANELS - 1);
  const panels = Array.from({ length: PANELS - 1 }, (_, i) => shuffled[(first + i) % shuffled.length]);
  panels.splice(at, 0, sorted);
  return { panels, real: at };
}

/** One scale for every panel in every round, so that a panel cannot be told apart by its axis. */
export function extent(real: number[], shuffled: number[][]): [number, number] {
  const all = [...real, ...shuffled.flat()];
  return [Math.floor(Math.min(...all) / 10) * 10, Math.ceil(Math.max(...all) / 10) * 10];
}

export const gapOf = (panel: number[]) => panel[panel.length - 1] - panel[0];
