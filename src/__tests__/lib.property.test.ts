import * as fc from 'fast-check';
import { formatMonth, sortEntries, validateEntry } from '../lib/entries';
import { sample, validEntry } from './fixtures';

describe('validateEntry', () => {
  it('accepts every entry that follows the rules', () => {
    fc.assert(fc.property(validEntry, (e) => validateEntry(e).length === 0));
  });

  it('rejects an entry without a post or DataDNA link', () => {
    fc.assert(
      fc.property(validEntry, (e) => {
        const bad = { ...e, kind: 'entry' as const, links: { challenge: e.links.challenge } };
        return validateEntry(bad).some((m) => m.includes('needs links.post'));
      }),
    );
  });

  it('rejects a score on practice work', () => {
    const bad = { ...sample, score: { storytelling: 4, design: 4, technical: 4, insights: 4 } };
    expect(validateEntry(bad)).toContain('a score needs kind "entry" and links.datadna');
  });

  it('accepts a dashboard only at /<id>/dashboard/', () => {
    fc.assert(
      fc.property(validEntry, fc.string(), (e, path) => {
        const ok = validateEntry({ ...e, links: { ...e.links, dashboard: `/${e.id}/dashboard/` } }).length === 0;
        const other = validateEntry({ ...e, links: { ...e.links, dashboard: path } });
        return ok && (path === `/${e.id}/dashboard/` || other.includes('links.dashboard must be /<id>/dashboard/'));
      }),
    );
  });

  it('rejects alt text that hides the synthetic data', () => {
    const bad = { ...sample, image: { ...sample.image, alt: 'People dashboard' } };
    expect(validateEntry(bad)).toContain('image.alt must say the data is synthetic');
    expect(validateEntry({ ...sample, card: { ...sample.card, alt: 'Bars' } })).toContain('card.alt must say the data is synthetic');
  });

  it('accepts real data only with a source and alt texts that say so (ADR 0011)', () => {
    const say = (alt: string) => ({ ...sample, data: 'real' as const, source: 'City shelter', image: { ...sample.image, alt }, card: { ...sample.card, alt } });
    expect(validateEntry(say('Bars, real data'))).toEqual([]);
    expect(validateEntry(say('Bars, synthetic data'))).toContain('card.alt must say the data is real');
    expect(validateEntry({ ...say('Bars, real data'), source: undefined })).toContain('source is for real data, and real data needs one');
    expect(validateEntry({ ...sample, source: 'City shelter' })).toContain('source is for real data, and real data needs one');
  });

  it('rejects a question or finding over the limit', () => {
    fc.assert(
      fc.property(fc.integer({ min: 141, max: 400 }), (n) =>
        validateEntry({ ...sample, question: 'x'.repeat(n) }).length > 0,
      ),
    );
  });
});

describe('sortEntries', () => {
  it('puts the newest month first and keeps every entry', () => {
    fc.assert(
      fc.property(fc.array(validEntry, { maxLength: 20 }), (list) => {
        const sorted = sortEntries(list);
        const ordered = sorted.every((e, i) => i === 0 || sorted[i - 1].month >= e.month);
        return ordered && sorted.length === list.length;
      }),
    );
  });
});

describe('formatMonth', () => {
  it('writes the month name and year', () => {
    expect(formatMonth('2026-12')).toBe('December 2026');
    expect(formatMonth('2026-05')).toBe('May 2026');
  });
});
