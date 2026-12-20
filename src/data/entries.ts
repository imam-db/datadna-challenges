import type { Entry } from '../types';

// Every DataDNA challenge shown on datadna.vvizh.com. Order does not matter: the gallery sorts by month.
// Rules (checked by src/__tests__/entries.test.ts, see docs/specs/gallery.md):
// - 'entry' only if submitted before the deadline, and it needs links.post or links.datadna
// - images live in public/entries/, keep the "Synthetic data, DataDNA …" footer, and alt says "synthetic"
// - no dataset files in this repo (ADR 0002)
export const entries: Entry[] = [
  {
    id: '2026-05-music-streaming',
    program: 'datadna',
    month: '2026-05',
    company: 'Music streaming platform',
    topic: 'Engagement, churn and fraud',
    question: 'Where are the opportunities and risks for a streaming platform, and what should its leaders do next?',
    finding: '50.2% of users are flagged as fraud, and they drive 67.7% of session revenue and 49.5% of current MRR.',
    tools: ['Python', 'pandas', 'React', 'ECharts'],
    kind: 'practice',
    image: {
      src: '/entries/2026-05-music-streaming.webp',
      alt: 'Executive overview of a music streaming dashboard on synthetic data, with country, tier and month filters, a switch to exclude fraud-flagged users and an Opportunities tab: current MRR $8,139, 50.2% of users flagged as fraud, monthly recurring revenue from 2021 to 2024, a health scorecard, and the top three findings and recommendations.',
      width: 1600,
      height: 1190,
    },
    links: {
      challenge:
        'https://datadna.onyxdata.co.uk/challenges/may-2026-datadna-engagement-subscription-churn-content-performance-analytics-challenge/',
      dashboard: '/2026-05-music-streaming/dashboard/',
    },
  },
];
