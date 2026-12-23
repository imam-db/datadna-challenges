import * as fc from 'fast-check';
import type { Entry } from '../types';
import { FINDING_MAX, QUESTION_MAX } from '../lib/entries';

export const sample: Entry = {
  id: '2026-12-wealdmere',
  program: 'datadna',
  month: '2026-12',
  company: 'Wealdmere Group',
  topic: 'People analytics',
  question: 'Did the April 2025 store rota and pay reset work, and where are people being lost?',
  finding: 'Leavers in the first 90 days fell after the reset.',
  tools: ['Power BI', 'DAX'],
  kind: 'practice',
  data: 'synthetic',
  image: { src: '/entries/2026-12-wealdmere.webp', alt: 'People dashboard, synthetic data', width: 1600, height: 900 },
  card: { src: '/entries/2026-12-wealdmere-card.webp', alt: 'Turnover bars, synthetic data', width: 1080, height: 810 },
  links: {
    challenge: 'https://datadna.onyxdata.co.uk/challenges/december-2026-datadna-wealdmere-group-people-analytics-challenge/',
  },
};

const word = fc.stringMatching(/^[a-z0-9]{1,8}$/);
const text = (max: number) => fc.string({ minLength: 1, maxLength: max }).filter((s) => s.trim().length > 0);

/** Entries that follow every rule in validateEntry. */
export const validEntry: fc.Arbitrary<Entry> = fc
  .record({
    year: fc.integer({ min: 2024, max: 2030 }),
    month: fc.integer({ min: 1, max: 12 }),
    slug: word,
    company: text(40),
    topic: text(40),
    question: text(QUESTION_MAX),
    finding: text(FINDING_MAX),
    tools: fc.array(text(20), { minLength: 1, maxLength: 4 }),
    kind: fc.constantFrom<Entry['kind']>('entry', 'practice'),
  })
  .map(({ year, month, slug, kind, ...rest }) => {
    const m = `${year}-${String(month).padStart(2, '0')}`;
    return {
      ...rest,
      id: `${m}-${slug}`,
      program: 'datadna' as const,
      month: m,
      kind,
      data: 'synthetic' as const,
      image: { src: `/entries/${m}-${slug}.webp`, alt: 'Dashboard on synthetic data', width: 1600, height: 900 },
      card: { src: `/entries/${m}-${slug}-card.webp`, alt: 'Chart on synthetic data', width: 1080, height: 810 },
      links: {
        challenge: 'https://datadna.onyxdata.co.uk/challenges/x/',
        ...(kind === 'entry' ? { post: 'https://www.linkedin.com/feed/update/urn:li:activity:1/' } : {}),
      },
    };
  });
