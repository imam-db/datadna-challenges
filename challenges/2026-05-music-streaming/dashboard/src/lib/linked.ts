// Charts that show the same things answer each other (docs/specs/2026-12-decision-first-linked-colours.md): pointing at a
// name in one marks it in the others. Shared by the May, November and December dashboards; keep the copies identical.

/** Where something is drawn: which mark of which series. */
export interface Mark {
  name: string;
  seriesIndex: number;
  dataIndex: number;
  /** Its label on the category axis, when that is not its name. */
  axis?: string;
}

type Listener = (name: string | null, source: unknown) => void;
const listeners = new Set<Listener>();

export const linked = {
  /** Mark a name everywhere but in `source`, which marks its own; null clears the mark. */
  show(name: string | null, source: unknown = null) {
    for (const f of listeners) f(name, source);
  },
  subscribe(f: Listener): () => void {
    listeners.add(f);
    return () => {
      listeners.delete(f);
    };
  },
};

interface Pointed { componentType?: string; seriesIndex?: number; dataIndex?: number; value?: unknown }

/** The name under the pointer: a mark, or its label on the axis. */
export function nameAt(marks: Mark[], p: Pointed): string | null {
  const hit = p.componentType === 'yAxis' ? marks.find((m) => (m.axis ?? m.name) === p.value) : marks.find((m) => m.seriesIndex === p.seriesIndex && m.dataIndex === p.dataIndex);
  return hit?.name ?? null;
}

interface Chart {
  on: (event: string, handler: (p: unknown) => void) => unknown;
  dispatchAction: (action: { type: string; seriesIndex?: number; dataIndex?: number }) => void;
}

/** Links a chart to the others. `current` gives its marks and what selecting one does; returns the way out. */
export function link(chart: Chart, current: () => { marks?: Mark[]; onOpen?: (name: string) => void }): () => void {
  const at = (p: unknown) => nameAt(current().marks ?? [], p as Pointed);
  chart.on('click', (p) => {
    const name = at(p);
    if (name) current().onOpen?.(name);
  });
  chart.on('mouseover', (p) => {
    const name = at(p);
    if (name) linked.show(name, (p as Pointed).componentType === 'yAxis' ? null : chart);
  });
  chart.on('mouseout', (p) => {
    if (at(p)) linked.show(null);
  });
  return linked.subscribe((name, source) => {
    const { marks } = current();
    if (source === chart || !marks) return;
    chart.dispatchAction({ type: 'downplay' });
    for (const m of marks) if (m.name === name) chart.dispatchAction({ type: 'highlight', seriesIndex: m.seriesIndex, dataIndex: m.dataIndex });
  });
}
