// Charts that show the same stores answer each other (docs/specs/2026-10-sunrise-coffee.md): pointing at a store in one
// marks it in the others, and selecting it opens its own page.

/** Where a store is drawn: which mark of which series. */
export interface StoreMark {
  store: string;
  seriesIndex: number;
  dataIndex: number;
}

type Listener = (store: string | null, source: unknown) => void;
const listeners = new Set<Listener>();

export const linked = {
  /** Mark a store everywhere but in `source`, which marks its own; null clears the mark. */
  show(store: string | null, source: unknown = null) {
    for (const f of listeners) f(store, source);
  },
  subscribe(f: Listener): () => void {
    listeners.add(f);
    return () => {
      listeners.delete(f);
    };
  },
};

export const storeHref = (store: string) => `#store/${encodeURIComponent(store)}`;

/** The store under the pointer: a mark, or its name on the axis. */
export function storeAt(marks: StoreMark[], p: { componentType?: string; seriesIndex?: number; dataIndex?: number; value?: unknown }): string | null {
  const hit = p.componentType === 'yAxis' ? marks.find((m) => m.store === p.value) : marks.find((m) => m.seriesIndex === p.seriesIndex && m.dataIndex === p.dataIndex);
  return hit?.store ?? null;
}
