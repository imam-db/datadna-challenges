import type { ReactNode } from 'react';
import { useData } from '../store';
import { TAB_LABELS, type TabId } from '../lib/router';

export const FOOTER_TEXT = 'Synthetic data, DataDNA May 2026 challenge.';

export function TabShell({ tab, children }: { tab: TabId; children: ReactNode }) {
  const narrative = useData()._narratives?.sections[tab];
  return (
    <div id={`tab-${tab}`} role="tabpanel" aria-labelledby={`tabbtn-${tab}`} className="mx-auto max-w-[1560px] px-6 pb-6 pt-5">
      <div className="mb-4">
        <h2 className="font-heading text-2xl leading-tight text-body">{TAB_LABELS[tab]}</h2>
        {narrative && <p className="mt-1 max-w-4xl text-sm leading-relaxed text-muted">{narrative.summary}</p>}
      </div>
      {children}
      <footer className="mt-6 border-t border-line pt-3 font-mono text-[11px] text-muted">{FOOTER_TEXT}</footer>
    </div>
  );
}
