import { useEffect } from 'react';
import type { Entry } from './types';
import { entries as allEntries } from './data/entries';
import { findEntry, formatMonth, sortEntries } from './lib/entries';
import Home from './pages/Home';
import EntryPage from './pages/EntryPage';
import NotFound from './pages/NotFound';

const SITE_TITLE = 'DataDNA challenges · vvizh.';

/** '/' → home, '/<id>/' → entry, anything else → not found. Unknown paths reach here via the SPA fallback. */
export function route(pathname: string, list: readonly Entry[]) {
  const slug = pathname.replace(/^\/+|\/+$/g, '');
  if (slug === '') return { page: 'home' as const };
  const entry = findEntry(list, slug);
  return entry ? { page: 'entry' as const, entry } : { page: 'not-found' as const };
}

export default function App({
  entries = allEntries,
  pathname = window.location.pathname,
}: {
  entries?: readonly Entry[];
  pathname?: string;
}) {
  const r = route(pathname, entries);

  useEffect(() => {
    document.title =
      r.page === 'entry' ? `${r.entry.company} · ${formatMonth(r.entry.month)} · ${SITE_TITLE}` : SITE_TITLE;
  }, [r]);

  return (
    <div className="mx-auto min-h-screen max-w-6xl px-5 py-10 md:px-8 md:py-16">
      {r.page === 'home' && <Home entries={sortEntries(entries)} />}
      {r.page === 'entry' && <EntryPage entry={r.entry} />}
      {r.page === 'not-found' && <NotFound />}
      <footer className="mt-20 border-t border-white/10 pt-6 font-mono text-xs text-muted">
        All data on this site is synthetic, from{' '}
        <a className="underline hover:text-body" href="https://datadna.onyxdata.co.uk/">DataDNA</a> challenges by Onyx
        Data. Analysis and dashboards by <a className="underline hover:text-body" href="https://vvizh.com/">vvizh.</a>
      </footer>
    </div>
  );
}
