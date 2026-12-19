import type { Entry } from '../types';
import { formatMonth } from '../lib/entries';
import KindLabel from '../components/KindLabel';
import Tools from '../components/Tools';

const REPO = 'https://github.com/imam-db/datadna-challenges/tree/main/challenges';

export default function EntryPage({ entry }: { entry: Entry }) {
  const links: [string, string | undefined][] = [
    ['LinkedIn post', entry.links.post],
    ['DataDNA entry', entry.links.datadna],
    ['Open the report', entry.links.report],
    ['How it was built', `${REPO}/${entry.id}`],
    ['The challenge', entry.links.challenge],
  ];

  return (
    <main>
      <a href="/" className="font-mono text-xs text-muted hover:text-body">
        ← All challenges
      </a>
      <div className="mt-4 flex items-center gap-3 font-mono text-xs text-muted">
        <span>{formatMonth(entry.month)}</span>
        <KindLabel kind={entry.kind} />
      </div>
      <h1 className="mt-3 font-heading text-4xl md:text-5xl">
        {entry.company} · {entry.topic}
      </h1>

      <dl className="mt-8 grid max-w-3xl gap-6 md:grid-cols-2">
        <div>
          <dt className="font-mono text-xs uppercase tracking-wide text-muted">The question</dt>
          <dd className="mt-2">{entry.question}</dd>
        </div>
        <div>
          <dt className="font-mono text-xs uppercase tracking-wide text-muted">What the data said</dt>
          <dd className="mt-2">{entry.finding}</dd>
        </div>
      </dl>

      <a href={entry.links.dashboard ?? entry.image.src} className="mt-10 block">
        <img
          src={entry.image.src}
          alt={entry.image.alt}
          width={entry.image.width}
          height={entry.image.height}
          className="h-auto w-full rounded-lg border border-white/10"
        />
      </a>

      {entry.links.dashboard && (
        <a
          href={entry.links.dashboard}
          className="mt-6 inline-block rounded-md bg-accent px-4 py-2 font-medium text-background hover:opacity-90"
        >
          Open the dashboard →
        </a>
      )}

      <Tools tools={entry.tools} className="mt-6" />

      {entry.score && (
        <p className="mt-6 font-mono text-xs text-muted">
          DataDNA score: storytelling {entry.score.storytelling}, design {entry.score.design}, technical{' '}
          {entry.score.technical}, insights {entry.score.insights} (out of 5)
        </p>
      )}

      <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2">
        {links
          .filter((l): l is [string, string] => Boolean(l[1]))
          .map(([label, href]) => (
            <li key={label}>
              <a href={href} className="text-accent underline-offset-4 hover:underline" target="_blank" rel="noreferrer">
                {label} ↗
              </a>
            </li>
          ))}
      </ul>
    </main>
  );
}
