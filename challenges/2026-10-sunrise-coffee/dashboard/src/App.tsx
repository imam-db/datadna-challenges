import { useEffect, useState } from 'react';
import type { Site } from './lib/site';
import type { DashboardData } from './lib/types';
import { useTabBar } from './lib/useTabBar';
import { CalendarTab, LoyaltyTab, MethodTab, MixTab, SitesTab, StoresTab, StoreTab, SummaryTab } from './tabs/Tabs';

export const TABS = [
  { id: 'summary', label: 'Summary', blurb: 'What the Chief Commercial Officer needs to know before choosing the 2025 sites.' },
  { id: 'stores', label: 'Stores', blurb: 'Which stores, regions and formats make money, and why.' },
  { id: 'store', label: 'One store', blurb: 'Why one store earns more or less than the average: its sales, rent and staffing.' },
  { id: 'loyalty', label: 'Loyalty', blurb: 'Whether the loyalty programme brings extra sales, and what it would take to pay for itself.' },
  { id: 'mix', label: 'Revenue mix', blurb: 'What customers buy, whether it is shifting, and which products earn the most.' },
  { id: 'calendar', label: 'Calendar', blurb: 'Days of the week, bank holidays and months, and whether staffing follows sales.' },
  { id: 'sites', label: 'New sites', blurb: 'What a new site can afford in rent and staffing, from what the 60 stores earn today.' },
  { id: 'method', label: 'Method', blurb: 'How each number is measured, the rows behind it, and what the data cannot show.' },
] as const;
export type TabId = (typeof TABS)[number]['id'];

const GITHUB = 'https://github.com/imam-db/datadna-challenges/tree/main/challenges/2026-10-sunrise-coffee';

function tabFromHash(): TabId {
  const h = window.location.hash.replace('#', '').split('/')[0];
  return (TABS.find((t) => t.id === h)?.id ?? 'summary') as TabId;
}

/** What follows the tab id in the hash: the store in #store/Belfast%20Yard. */
function paramFromHash(): string {
  try {
    return decodeURIComponent(window.location.hash.replace('#', '').split('/').slice(1).join('/'));
  } catch {
    return '';
  }
}

export function App({ data }: { data: DashboardData }) {
  const [tab, setTab] = useState<TabId>(tabFromHash);
  const [param, setParam] = useState(paramFromHash);
  const [site, setSite] = useState<Site | null>(null);
  useEffect(() => {
    const on = () => {
      setTab(tabFromHash());
      setParam(paramFromHash());
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  // A store opened from a chart further down the page starts at its top. Other tabs keep the browser's own position,
  // so going back returns to that chart.
  useEffect(() => {
    if (tab === 'store' && window.scrollY > 0) window.scrollTo({ top: 0 });
  }, [tab, param]);
  const current = TABS.find((t) => t.id === tab)!;
  const bar = useTabBar(tab);
  const body = {
    summary: <SummaryTab data={data} />,
    stores: <StoresTab data={data} />,
    store: <StoreTab data={data} store={param} />,
    loyalty: <LoyaltyTab data={data} />,
    mix: <MixTab data={data} />,
    calendar: <CalendarTab data={data} />,
    sites: <SitesTab data={data} chosen={site} onChoose={setSite} />,
    method: <MethodTab data={data} />,
  }[tab];

  return (
    <div className="min-h-screen bg-background">
      <header className="contents md:block md:border-b md:border-line">
        <div className="contents md:mx-auto md:flex md:max-w-[1560px] md:flex-wrap md:items-end md:justify-between md:gap-4 md:px-6 md:pt-5">
          <div className="px-6 pb-3 pt-5 md:p-0 md:pb-3">
            <p className="font-mono text-[11px] uppercase tracking-wider text-accent">DataDNA · October 2026</p>
            <h1 className="font-heading text-3xl leading-tight text-body">Sunrise Coffee store review</h1>
            <p className="text-xs text-muted">{data.meta.period} · {data.meta.stores} UK stores</p>
            <p className="mt-1 flex gap-4 text-xs text-muted">
              <a className="-my-2 py-2 hover:text-accent" href="../">← Gallery entry</a>
              <a className="-my-2 py-2 hover:text-accent" href={`${GITHUB}/analysis/findings.md`}>Findings</a>
              <a className="-my-2 py-2 hover:text-accent" href={GITHUB}>Source</a>
            </p>
          </div>
          <div ref={bar.anchor} className="md:hidden" aria-hidden="true" />
          <nav ref={bar.nav} aria-label="Dashboard tabs" role="tablist" className="sticky top-0 z-30 flex gap-1 overflow-x-auto whitespace-nowrap border-b border-line bg-background/95 px-3 backdrop-blur [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:static md:z-auto md:flex-wrap md:overflow-visible md:whitespace-normal md:border-0 md:bg-transparent md:px-0 md:backdrop-blur-none">
            {TABS.map((t) => (
              <a
                key={t.id} id={`tabbtn-${t.id}`} role="tab" href={`#${t.id}`} aria-selected={t.id === tab} aria-controls={`tab-${t.id}`}
                className={`shrink-0 border-b-2 px-3 pb-3 pt-3 text-sm md:pt-1 ${t.id === tab ? 'border-accent text-accent' : 'border-transparent text-muted hover:text-body'}`}
              >
                {t.label}
              </a>
            ))}
          </nav>
        </div>
      </header>
      <main id={`tab-${tab}`} role="tabpanel" aria-labelledby={`tabbtn-${tab}`} className="mx-auto max-w-[1560px] px-6 pb-6 pt-5">
        <div className="mb-4">
          <h2 className="font-heading text-2xl leading-tight text-body">{current.label}</h2>
          <p className="mt-1 max-w-4xl text-sm text-muted">{current.blurb}</p>
        </div>
        {body}
        <footer className="mt-6 border-t border-line pt-3 font-mono text-[11px] text-muted">{data.meta.footer}</footer>
      </main>
    </div>
  );
}
