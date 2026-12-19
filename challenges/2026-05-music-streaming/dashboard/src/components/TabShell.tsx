import type { ReactNode } from 'react';
import { useData, useFilters } from '../store';
import { TAB_LABELS, type TabId } from '../lib/router';
import { activeDimensions } from '../lib/filters';
import { hasCubes, select, selectionFrom, total } from '../lib/cubes';

/** Below this many users, rates and shares move a lot with one or two users. */
export const SMALL_GROUP = 50;

export const FOOTER_TEXT = 'Synthetic data, DataDNA May 2026 challenge.';

export function TabShell({ tab, children }: { tab: TabId; children: ReactNode }) {
  const data = useData();
  const { state } = useFilters();
  const narrative = data._narratives?.sections[tab];
  const filtered = activeDimensions(state).length > 0;
  // The headline comes from the findings, written for all users and all months.
  const scoped = filtered || data._population === 'genuine';
  const users = filtered && hasCubes(data) ? total(select(data, 'users', selectionFrom(state, data)), ['users'] as const).users : null;
  return (
    <div id={`tab-${tab}`} role="tabpanel" aria-labelledby={`tabbtn-${tab}`} className="mx-auto max-w-[1560px] px-6 pb-6 pt-5">
      <div className="mb-4">
        <h2 className="font-heading text-2xl leading-tight text-body">{TAB_LABELS[tab]}</h2>
        {narrative && <p className="mt-1 max-w-4xl text-sm leading-relaxed text-muted">{narrative.summary}</p>}
        {narrative && scoped && (
          <p className="mt-1 font-mono text-[10px] uppercase tracking-wider text-muted/80" data-testid="headline-scope">
            This line is about all users and all months; the cards below follow your selection.
          </p>
        )}
        {users !== null && users < SMALL_GROUP && (
          <p role="status" aria-label="Small group" className="mt-3 max-w-4xl rounded-md border border-warn/40 bg-warn/10 px-3 py-1.5 text-xs text-warn">
            {users === 0
              ? 'No users match these filters.'
              : `Only ${users} ${users === 1 ? 'user matches' : 'users match'} these filters, so rates and shares below can move a lot with one or two users. Read them as rough.`}
          </p>
        )}
      </div>
      {children}
      <footer className="mt-6 border-t border-line pt-3 font-mono text-[11px] text-muted">{FOOTER_TEXT}</footer>
    </div>
  );
}
