import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { DataProvider, FilterProvider } from './store';
import { FilterBar } from './components/FilterBar';
import { TAB_IDS, TAB_LABELS, hashForTab, tabFromHash, type TabId } from './lib/router';
import type { DashboardData } from './lib/types';
import { ExecutiveTab } from './tabs/ExecutiveTab';
import { RevenueTab } from './tabs/RevenueTab';
import { ListeningTab } from './tabs/ListeningTab';
import { ContentTab } from './tabs/ContentTab';
import { SegmentsTab } from './tabs/SegmentsTab';
import { FraudTab } from './tabs/FraudTab';

const TABS: Record<TabId, () => ReactNode> = {
  executive: () => <ExecutiveTab />,
  revenue: () => <RevenueTab />,
  listening: () => <ListeningTab />,
  content: () => <ContentTab />,
  segments: () => <SegmentsTab />,
  fraud: () => <FraudTab />,
};

/** Active tab, kept in sync with the URL hash. Switching tabs never touches filter state. */
export function useHashTab(): [TabId, (tab: TabId) => void] {
  const [tab, setTab] = useState<TabId>(() => tabFromHash(window.location.hash));
  useEffect(() => {
    const onHash = () => setTab(tabFromHash(window.location.hash));
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  const select = useCallback((next: TabId) => {
    window.history.replaceState(null, '', hashForTab(next));
    setTab(next);
  }, []);
  return [tab, select];
}

export function App({ data }: { data: DashboardData | null | undefined }) {
  const [tab, select] = useHashTab();

  if (!data || Object.keys(data).length === 0) {
    return (
      <div role="alert" className="m-6 rounded-xl border border-bad/50 bg-bad/10 p-6 text-sm text-body">
        Dashboard data is missing. Run <code className="font-mono">npm run data</code> to generate it from the analysis outputs.
      </div>
    );
  }

  const meta = data._narratives?.meta;
  return (
    <DataProvider data={data}>
      <FilterProvider>
        <header className="border-b border-line">
          <div className="mx-auto flex max-w-[1560px] flex-wrap items-end justify-between gap-x-6 gap-y-3 px-6 pb-0 pt-5">
            <div className="pb-3">
              <p className="font-mono text-[11px] uppercase tracking-wider text-accent">DataDNA · May 2026</p>
              <h1 className="font-heading text-3xl leading-tight text-body">Music streaming analytics</h1>
              {meta && <p className="mt-0.5 text-xs text-muted">{meta.period} · {meta.scope}</p>}
            </div>
            <nav role="tablist" aria-label="Dashboard sections" className="flex flex-wrap gap-1">
              {TAB_IDS.map((id) => (
                <button
                  key={id}
                  id={`tabbtn-${id}`}
                  role="tab"
                  type="button"
                  aria-selected={tab === id}
                  aria-controls={`tab-${id}`}
                  data-tab={id}
                  onClick={() => select(id)}
                  className={`border-b-2 px-3 py-2.5 text-sm transition-colors focus:outline-none focus-visible:text-accent ${
                    tab === id ? 'border-accent text-accent' : 'border-transparent text-muted hover:text-body'
                  }`}
                >
                  {TAB_LABELS[id]}
                </button>
              ))}
            </nav>
          </div>
        </header>
        <FilterBar />
        <main>{TABS[tab]()}</main>
      </FilterProvider>
    </DataProvider>
  );
}
