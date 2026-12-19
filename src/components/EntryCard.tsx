import type { Entry } from '../types';
import { formatMonth } from '../lib/entries';
import KindLabel from './KindLabel';
import Tools from './Tools';

export default function EntryCard({ entry }: { entry: Entry }) {
  return (
    <article className="flex flex-col overflow-hidden rounded-lg border border-white/10 bg-white/[0.02]">
      <a href={`/${entry.id}/`} className="block bg-black/40">
        <img
          src={entry.image.src}
          alt={entry.image.alt}
          width={entry.image.width}
          height={entry.image.height}
          loading="lazy"
          className="aspect-[4/3] w-full object-cover object-top"
        />
      </a>
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex items-center justify-between gap-3 font-mono text-xs text-muted">
          <span>{formatMonth(entry.month)}</span>
          <KindLabel kind={entry.kind} />
        </div>
        <h2 className="font-heading text-xl leading-snug">
          <a href={`/${entry.id}/`} className="hover:text-accent">
            {entry.company} · {entry.topic}
          </a>
        </h2>
        <p className="text-sm text-muted">{entry.question}</p>
        <p className="text-sm">{entry.finding}</p>
        <Tools tools={entry.tools} className="mt-auto pt-2" />
      </div>
    </article>
  );
}
