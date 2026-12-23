import { useEffect, useState } from 'react';
import type { DashboardData } from './lib/types';
import { useTabBar } from './lib/useTabBar';
import { LateTab, MethodTab, MoneyTab, OpenedTab, PeaksTab, SummaryTab } from './tabs/Tabs';

export const TABS = [
  { id: 'summary', label: 'Summary', blurb: 'What the complaints about one US bank warn about, and what the regulator could do first.' },
  { id: 'opened', label: 'Opened in their name', blurb: 'Bank accounts and cards that customers say someone else opened: when it began, where, and how the bank answers.' },
  { id: 'late', label: 'Late answers', blurb: 'Two waves of answers after the deadline, and the week in which an alarm would have caught the first.' },
  { id: 'money', label: 'Money back', blurb: 'Which complaints end with money returned to the customer.' },
  { id: 'peaks', label: 'Peaks', blurb: 'What made the number of complaints grow, and two outside events in it.' },
  { id: 'method', label: 'Method', blurb: 'Which columns of the file are real, how the numbers are measured, and what complaints cannot show.' },
] as const;
export type TabId = (typeof TABS)[number]['id'];

const GITHUB = 'https://github.com/imam-db/datadna-challenges/tree/main/challenges/2025-10-consumer-complaints';

function tabFromHash(): TabId {
  const h = window.location.hash.replace('#', '');
  return (TABS.find((t) => t.id === h)?.id ?? 'summary') as TabId;
}

export function App({ data }: { data: DashboardData }) {
  const [tab, setTab] = useState<TabId>(tabFromHash);
  useEffect(() => {
    const on = () => setTab(tabFromHash());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  const current = TABS.find((t) => t.id === tab)!;
  const bar = useTabBar(tab);
  const body = {
    summary: <SummaryTab data={data} />,
    opened: <OpenedTab data={data} />,
    late: <LateTab data={data} />,
    money: <MoneyTab data={data} />,
    peaks: <PeaksTab data={data} />,
    method: <MethodTab data={data} />,
  }[tab];

  return (
    <div className="min-h-screen bg-background">
      <header className="contents md:block md:border-b md:border-line">
        <div className="contents md:mx-auto md:flex md:max-w-[1560px] md:flex-wrap md:items-end md:justify-between md:gap-4 md:px-6 md:pt-5">
          <div className="px-6 pb-3 pt-5 md:p-0 md:pb-3">
            <p className="font-mono text-[11px] uppercase tracking-wider text-accent">DataDNA · October 2025</p>
            <h1 className="font-heading text-3xl leading-tight text-body">What do a bank’s complaints warn about?</h1>
            <p className="text-xs text-muted">One large US bank · {data.meta.period} · real complaints to the regulator</p>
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
