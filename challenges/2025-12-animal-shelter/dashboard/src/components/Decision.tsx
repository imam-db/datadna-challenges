// The first tab opens with what to do (docs/specs/2026-12-decision-first-linked-colours.md): the first recommendation as a
// headline with its number, then the next ones with one number each and a link to the evidence.
// Shared by the May, November and December dashboards; keep the copies identical.
import type { ReactNode } from 'react';

export interface Action {
  title: string;
  text: string;
  value: string;
  /** What the value counts, and its interval or condition. */
  unit: string;
  href: string;
  link: string;
}

const LINK = 'text-sm text-accent underline decoration-line underline-offset-4 hover:decoration-accent';
const bare = (title: string) => title.replace(/\.$/, '');

export function Decision({ first, heading, next, children }: { first: Action; heading: string; next: Action[]; children?: ReactNode }) {
  return (
    <section className="rounded-xl border border-line bg-surface" aria-labelledby="decision" data-testid="decision">
      <div className="grid gap-x-10 gap-y-5 p-5 md:p-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:items-end">
        <div>
          <h3 id="decision" className="max-w-3xl font-heading text-2xl leading-tight text-body md:text-4xl">{bare(first.title)}</h3>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted">{first.text}</p>
        </div>
        <div>
          <p className="font-heading text-3xl leading-tight text-body">{first.value}</p>
          <p className="mt-1 text-xs leading-relaxed text-muted">{first.unit}</p>
          <a className={`mt-2 inline-block py-1 ${LINK}`} href={first.href}>{first.link}</a>
        </div>
      </div>
      {next.length > 0 && <h3 className="border-t border-line px-5 pt-5 text-sm font-medium text-body md:px-6">{heading}</h3>}
      {next.length > 0 && <ul className={`grid gap-x-8 gap-y-6 px-5 pb-5 pt-3 md:px-6 ${next.length > 2 ? 'md:grid-cols-3' : 'md:grid-cols-2'}`}>
        {next.map((a) => (
          <li key={a.title} className="flex flex-col">
            <h4 className="text-sm font-medium text-body">{bare(a.title)}</h4>
            <p className="mt-1 font-heading text-3xl leading-tight text-body">{a.value}</p>
            <p className="text-xs leading-relaxed text-muted">{a.unit}</p>
            <p className="mt-2 text-[13px] leading-relaxed text-muted">{a.text}</p>
            <a className={`mt-auto self-start pb-1 pt-2 ${LINK}`} href={a.href}>{a.link}</a>
          </li>
        ))}
      </ul>}
      {children && <p className="border-t border-line px-5 py-3 text-xs leading-relaxed text-muted md:px-6">{children}</p>}
    </section>
  );
}
