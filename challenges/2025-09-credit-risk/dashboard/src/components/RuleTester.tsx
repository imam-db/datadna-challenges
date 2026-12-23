// Switch lending rules on and off and see what they avoid and whom they refuse. All numbers come from lib/rules.ts.
import type { ReactNode } from 'react';
import { CUTOFFS, PROFILES, RULES, type Tested } from '../lib/rules';
import type { RuleId } from '../lib/types';

const num = (x: number) => x.toLocaleString('en-GB');
const million = (x: number) => (x === 0 ? '$0' : `$${(x / 1e6).toFixed(1)} million`);
const BUTTON = 'rounded border border-line px-3 py-2 text-xs text-muted hover:border-accent hover:text-accent aria-pressed:border-accent aria-pressed:text-accent';

export const PRESETS: [string, RuleId[]][] = [['Six profiles', PROFILES], ['Two cut-offs', CUTOFFS], ['No rule', []]];
const equal = (a: readonly RuleId[], b: readonly RuleId[]) => a.length === b.length && a.every((x) => b.includes(x));

function Result({ label, value, children }: { label: string; value: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="font-heading text-3xl leading-tight text-body">{value}</dd>
      <dd className="text-xs text-muted">{children}</dd>
    </div>
  );
}

function Group({ title, ids, on, toggle }: { title: string; ids: RuleId[]; on: readonly RuleId[]; toggle: (id: RuleId) => void }) {
  return (
    <fieldset>
      <legend className="mb-1 text-xs font-medium text-body">{title}</legend>
      {ids.map((id) => (
        <label key={id} className="flex cursor-pointer items-start gap-3 rounded py-1.5 text-[13px] leading-snug text-muted hover:text-body has-[:checked]:text-body">
          <input type="checkbox" className="mt-0.5 h-4 w-4 shrink-0 accent-[#39ff8f]" checked={on.includes(id)} onChange={() => toggle(id)} />
          {RULES[id].long}
        </label>
      ))}
    </fieldset>
  );
}

export function RuleTester({ on, onChange, result, usual }: { on: readonly RuleId[]; onChange: (on: RuleId[]) => void; result: Tested; usual: number }) {
  const toggle = (id: RuleId) => onChange(on.includes(id) ? on.filter((x) => x !== id) : [...on, id]);
  return (
    <section className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-4" aria-labelledby="tester">
      <div>
        <h3 id="tester" className="text-sm font-medium text-body">Which loans would you refuse?</h3>
        <p className="mt-1 text-xs leading-relaxed text-muted">Switch rules on or off. A loan is refused when at least one rule fits it.</p>
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Ready-made choices">
        {PRESETS.map(([name, ids]) => <button key={name} type="button" className={BUTTON} aria-pressed={equal(on, ids)} onClick={() => onChange([...ids])}>{name}</button>)}
      </div>
      <Group title="Narrow profiles" ids={PROFILES} on={on} toggle={toggle} />
      <Group title="Broad cut-offs" ids={CUTOFFS} on={on} toggle={toggle} />
      <dl className="mt-auto grid grid-cols-2 gap-x-6 gap-y-4 border-t border-line pt-4" aria-live="polite" data-testid="tester-result">
        <Result label="Defaults avoided" value={`${result.avoidedPct.toFixed(1)}%`}>{num(result.avoided)} loans, {million(result.amountAvoided)}</Result>
        <Result label="Good borrowers refused" value={num(result.goodRefused)}>{result.goodPct.toFixed(1)}% of those who repaid, {million(result.amountGood)}</Result>
        <Result label="Loans refused" value={num(result.refused)}>out of all that were granted</Result>
        <Result label="Default rate left" value={result.leftPct === null ? '–' : `${result.leftPct.toFixed(1)}%`}>{usual}% without a rule</Result>
      </dl>
    </section>
  );
}
