import type { Entry } from '../types';

// Every DataDNA challenge shown on datadna.vvizh.com. Order does not matter: the gallery sorts by month.
// Rules (checked by src/__tests__/entries.test.ts, see docs/specs/gallery.md):
// - 'entry' only if submitted before the deadline, and it needs links.post or links.datadna
// - images live in public/entries/, keep the "Synthetic data, DataDNA …" footer, and alt says "synthetic"
// - no dataset files in this repo (ADR 0002)
export const entries: Entry[] = [
  {
    id: '2026-12-wealdmere',
    program: 'datadna',
    month: '2026-12',
    company: 'Wealdmere Group',
    topic: 'People analytics',
    question: 'Did the store rota and pay reset work, where is the company losing people, and what should the 2027 people plan prioritise?',
    finding: 'Store voluntary turnover fell from 41.8% to 24.4% after the reset, 15.9 points more than at the sites that did not take part.',
    tools: ['Python', 'pandas', 'React', 'ECharts'],
    kind: 'practice',
    image: {
      src: '/entries/2026-12-wealdmere.webp',
      alt: 'Summary of a people analytics dashboard for Wealdmere Group on synthetic data: month-end headcount 2,801, store voluntary turnover down from 41.8% to 24.4% after the April 2025 reset, 15.9 points more than at the comparison sites, 52.4% of resignations in the first year, 2.71% absence, a 6.3% median gender pay gap, a turnover line for stores against the other sites, and the top findings and 2027 priorities.',
      width: 1600,
      height: 1360,
    },
    links: {
      challenge: 'https://datadna.onyxdata.co.uk/challenges/december-2026-datadna-wealdmere-group-people-analytics-challenge/',
      dashboard: '/2026-12-wealdmere/dashboard/',
    },
  },
  {
    id: '2026-11-health-systems',
    program: 'datadna',
    month: '2026-11',
    company: 'Health systems in 32 countries',
    topic: 'Health system performance',
    question: 'How deep was the pandemic shock, who cleared their elective backlogs, and how does the United Kingdom compare with the EU?',
    finding: 'Elective waits rose 1.88 times from 2019 to 2021; by 2024 the UK waited 1.35 times as long as the EU, on 0.86 times its spending per person.',
    tools: ['Python', 'pandas', 'React', 'ECharts'],
    kind: 'practice',
    image: {
      src: '/entries/2026-11-health-systems.webp',
      alt: 'Summary of a health system performance dashboard on synthetic data for 32 countries, 2018 to 2024: ICU occupancy 81.8% in the acute pandemic phase, 65.1% of emergency patients seen within four hours in Recovery, elective waits 1.88 times longer in 2021 than 2019, the United Kingdom at 1.35 times the EU wait in 2024, 0.86 times its spending and 1.66 times its vacancy rate, a quarterly ICU and emergency department line, and the top findings and recommendations.',
      width: 1600,
      height: 1353,
    },
    links: {
      challenge: 'https://datadna.onyxdata.co.uk/challenges/november-2026-datadna-health-system-performance-analytics-challenge/',
      dashboard: '/2026-11-health-systems/dashboard/',
    },
  },
  {
    id: '2026-10-sunrise-coffee',
    program: 'datadna',
    month: '2026-10',
    company: 'Sunrise Coffee Chain',
    topic: 'Store performance',
    question: 'Which stores make money and why, does the loyalty programme bring extra sales, and what should guide the 2025 sites?',
    finding: 'Stores sell the same; rent and staffing decide profit. The margin is 27.4% in the lowest-cost quarter of stores and 10.0% in the highest.',
    tools: ['Python', 'pandas', 'React', 'ECharts'],
    kind: 'practice',
    image: {
      src: '/entries/2026-10-sunrise-coffee.webp',
      alt: 'Summary of a store performance dashboard for Sunrise Coffee on synthetic data: 18.8% net profit margin, 8.5% in London, rent and staffing explaining 80% of the differences in profit, £1.73 million of loyalty rewards, weekend sales 25.4% below weekdays, bars showing equal sales but falling profit from the lowest- to the highest-cost stores, and the top findings and recommendations.',
      width: 1600,
      height: 1309,
    },
    links: {
      challenge: 'https://datadna.onyxdata.co.uk/challenges/october-2026-datadna-sunrise-coffee-chain-analytics-challenge/',
      dashboard: '/2026-10-sunrise-coffee/dashboard/',
    },
  },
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
      alt: 'Executive overview of a music streaming dashboard on synthetic data, with country, tier and month filters, a switch to exclude fraud-flagged users and an Opportunities tab: current MRR $8,139, 50.2% of users flagged as fraud, monthly recurring revenue from 2021 to 2024, a health scorecard, and one line for each top finding and recommendation.',
      width: 1600,
      height: 1134,
    },
    links: {
      challenge:
        'https://datadna.onyxdata.co.uk/challenges/may-2026-datadna-engagement-subscription-churn-content-performance-analytics-challenge/',
      dashboard: '/2026-05-music-streaming/dashboard/',
    },
  },
];
