import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { DataProvider, FilterProvider } from './store';
import { FilterBar } from './components/FilterBar';
import { TAB_IDS, TAB_LABELS, hashForTab, tabFromHash, type TabId } from './lib/router';
import type { DashboardData } from './lib/types';
import { useTabBar } from './lib/useTabBar';
import { dataForPopulation, hasGenuineView, populationFromSearch, searchForPopulation, type Population } from './lib/population';
import { formatCurrency } from './lib/formatters';
import { ExecutiveTab } from './tabs/ExecutiveTab';
import { RevenueTab } from './tabs/RevenueTab';
import { ListeningTab } from './tabs/ListeningTab';
import { ContentTab } from './tabs/ContentTab';
import { SegmentsTab } from './tabs/SegmentsTab';
import { FraudTab } from './tabs/FraudTab';
import { OpportunitiesTab } from './tabs/OpportunitiesTab';

const REPO = 'https://github.com/imam-db/datadna-challenges';
const LINKS: [string, string][] = [
  ['← Gallery entry', '/2026-05-music-streaming/'],
  ['Findings', `${REPO}/blob/main/challenges/2026-05-music-streaming/analysis/findings.md`],
  ['Source', `${REPO}/tree/main/challenges/2026-05-music-streaming`],
];

const TABS: Record<TabId, () => ReactNode> = {
  executive: () => <ExecutiveTab />,
  revenue: () => <RevenueTab />,
  listening: () => <ListeningTab />,
  content: () => <ContentTab />,
  segments: () => <SegmentsTab />,
  opportunities: () => <OpportunitiesTab />,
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

/** Which users the dashboard shows, kept in the URL query (?users=genuine) next to the tab hash. */
export function usePopulation(): [Population, (next: Population) => void] {
  const [population, setPopulation] = useState<Population>(() => populationFromSearch(window.location.search));
  const select = useCallback((next: Population) => {
    const { pathname, search, hash } = window.location;
    window.history.replaceState(null, '', `${pathname}${searchForPopulation(search, next)}${hash}`);
    setPopulation(next);
  }, []);
  return [population, select];
}

function PopulationSwitch({ value, onChange }: { value: Population; onChange: (next: Population) => void }) {
  const options: [Population, string][] = [['all', 'Include'], ['genuine', 'Exclude']];
  return (
    <div role="radiogroup" aria-label="Fraud-flagged users" className="flex items-center gap-1.5 text-xs text-muted">
      <span>Fraud-flagged users</span>
      <div className="flex rounded-md border border-line p-0.5">
        {options.map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={value === id}
            onClick={() => onChange(id)}
            className={`rounded px-2.5 py-1 transition-colors focus:outline-none focus-visible:text-accent ${
              value === id ? 'bg-accent/15 text-accent' : 'text-muted hover:text-body'
            }`}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

function PopulationBanner({ data, tab }: { data: DashboardData; tab: TabId }) {
  const all = data.headline_numbers;
  const genuine = data.non_fraud?.headline_numbers;
  return (
    <div role="status" aria-label="User scope" className="border-b border-warn/30 bg-warn/10">
      <p className="mx-auto max-w-[1560px] px-6 py-2 text-xs text-body">
        {tab === 'fraud' ? (
          <>The Fraud tab always shows all users, so it is not affected by excluding fraud-flagged users.</>
        ) : (
          <>
            Showing the {genuine?.total_users ?? '–'} of {all?.total_users ?? '–'} users without a fraud flag
            {genuine?.latest_total_mrr_usd != null && <> (current MRR {formatCurrency(genuine.latest_total_mrr_usd, { precision: 0 })})</>}.
            The written findings and tab headlines describe all users.
          </>
        )}
      </p>
    </div>
  );
}

export function App({ data }: { data: DashboardData | null | undefined }) {
  const [tab, select] = useHashTab();
  const [population, setPopulation] = usePopulation();
  const bar = useTabBar(tab);
  const view = useMemo(() => (data ? dataForPopulation(data, population, tab) : data), [data, population, tab]);

  if (!data || Object.keys(data).length === 0) {
    return (
      <div role="alert" className="m-6 rounded-xl border border-bad/50 bg-bad/10 p-6 text-sm text-body">
        Dashboard data is missing. Run <code className="font-mono">npm run data</code> to generate it from the analysis outputs.
      </div>
    );
  }

  const meta = data._narratives?.meta;
  const canSwitch = hasGenuineView(data);
  const genuine = canSwitch && population === 'genuine';
  return (
    <DataProvider data={view ?? data}>
      <FilterProvider>
        <header className="contents md:block md:border-b md:border-line">
          <div className="contents md:mx-auto md:flex md:max-w-[1560px] md:flex-wrap md:items-end md:justify-between md:gap-x-6 md:gap-y-3 md:px-6 md:pt-5">
            <div className="px-6 pb-3 pt-5 md:p-0 md:pb-3">
              <p className="font-mono text-[11px] uppercase tracking-wider text-accent">DataDNA · May 2026</p>
              <h1 className="font-heading text-3xl leading-tight text-body">Music streaming analytics</h1>
              {meta && <p className="mt-0.5 text-xs text-muted">{meta.period} · {meta.scope}</p>}
              <nav aria-label="About this dashboard" className="mt-1 flex flex-wrap gap-x-4 text-xs">
                {LINKS.map(([label, href]) => (
                  <a key={label} href={href} className="-my-2 inline-block py-2 text-muted underline decoration-line underline-offset-2 hover:text-accent">
                    {label}
                  </a>
                ))}
              </nav>
            </div>
            <div ref={bar.anchor} className="md:hidden" aria-hidden="true" />
            <nav ref={bar.nav} role="tablist" aria-label="Dashboard sections" className="sticky top-0 z-30 flex gap-1 overflow-x-auto whitespace-nowrap border-b border-line bg-background/95 px-3 backdrop-blur [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:static md:z-auto md:flex-wrap md:overflow-visible md:whitespace-normal md:border-0 md:bg-transparent md:px-0 md:backdrop-blur-none">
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
                  className={`shrink-0 border-b-2 px-3 py-2.5 text-sm transition-colors focus:outline-none focus-visible:text-accent ${
                    tab === id ? 'border-accent text-accent' : 'border-transparent text-muted hover:text-body'
                  }`}
                >
                  {TAB_LABELS[id]}
                </button>
              ))}
            </nav>
          </div>
        </header>
        <FilterBar extra={canSwitch ? <PopulationSwitch value={population} onChange={setPopulation} /> : undefined} />
        {genuine && <PopulationBanner data={data} tab={tab} />}
        <main>{TABS[tab]()}</main>
      </FilterProvider>
    </DataProvider>
  );
}
