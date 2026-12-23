import type { Entry } from '../types';
import EntryCard from '../components/EntryCard';

export default function Home({ entries }: { entries: Entry[] }) {
  return (
    <main>
      <header className="max-w-2xl">
        <a href="https://vvizh.com/#content-series" className="font-mono text-xs text-muted hover:text-body">
          ← vvizh.
        </a>
        <h1 className="mt-4 font-heading text-4xl md:text-5xl">DataDNA challenges</h1>
        <p className="mt-4 text-muted">
          Each month DataDNA publishes an organisation, mostly a fictional one, its data, and the questions its leaders want answered. Each
          card below is one month: the question, a chart from the dashboard, and what the data said.
        </p>
      </header>

      {entries.length === 0 ? (
        <p className="mt-12 font-mono text-sm text-muted">No entries yet.</p>
      ) : (
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {entries.map((e) => (
            <EntryCard key={e.id} entry={e} />
          ))}
        </div>
      )}
    </main>
  );
}
