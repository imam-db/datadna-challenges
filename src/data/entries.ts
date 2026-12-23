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
      alt: 'Summary of a people analytics dashboard for Wealdmere Group on synthetic data: the decision to keep the store reset and test the rota in the contact centre, about 287 fewer resignations a year, three next actions with their numbers, store voluntary turnover down from 41.8% to 24.4%, 15.9 points more than at the comparison sites, a turnover line for stores against the other sites, and the top findings.',
      width: 1600,
      height: 1536,
    },
    card: {
      src: '/entries/2026-12-wealdmere-card.webp',
      alt: 'Bars of yearly voluntary turnover before and after the reset, synthetic data: stores fall from 41.8% to 24.4%, while distribution centres, the contact centre and head office change much less.',
      width: 1080,
      height: 810,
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
      alt: 'Summary of a health system performance dashboard on synthetic data for 32 countries, 2018 to 2024: the decision to find the cause of slow waits in the United Kingdom first, 1.99 times their 2019 level and 1.35 times the EU level, three next actions with their numbers, elective waits 1.88 times longer in 2021 than 2019, United Kingdom spending at 0.86 times and vacancies at 1.66 times the EU level, a quarterly ICU and emergency department line, and the top findings.',
      width: 1600,
      height: 1522,
    },
    card: {
      src: '/entries/2026-11-health-systems-card.webp',
      alt: 'Two lines of elective waiting weeks from 2018 to 2024, synthetic data: the EU peaks in 2021 and falls, the United Kingdom passes it in 2022 and stays higher.',
      width: 1080,
      height: 810,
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
      alt: 'Summary of a store performance dashboard for Sunrise Coffee on synthetic data: the decision to open 2025 sites only where rent and staffing stay under £25,000 a month, three actions with their value a year, 18.8% net profit margin, 8.5% in London, bars showing equal sales but falling profit from the lowest- to the highest-cost stores, and the top findings.',
      width: 1600,
      height: 1522,
    },
    card: {
      src: '/entries/2026-10-sunrise-coffee-card.webp',
      alt: 'Scatter of stores on synthetic data: the more a store pays for rent and staffing, the less net profit it makes a month.',
      width: 1080,
      height: 810,
    },
    links: {
      challenge: 'https://datadna.onyxdata.co.uk/challenges/october-2026-datadna-sunrise-coffee-chain-analytics-challenge/',
      dashboard: '/2026-10-sunrise-coffee/dashboard/',
    },
  },
  {
    id: '2026-04-maritime-terminals',
    program: 'datadna',
    month: '2026-04',
    company: 'Global Maritime Solutions',
    topic: 'Terminal efficiency',
    question: 'Which of 50 terminals are bottlenecks, what did the Suez blockage do, and how can movement times fall by 15%?',
    finding: 'No terminal is a proven bottleneck: the slowest and fastest are 66.9 hours apart, and random shuffles put them 74.6 hours apart.',
    tools: ['Python', 'pandas', 'React', 'ECharts'],
    kind: 'practice',
    image: {
      src: '/entries/2026-04-maritime-terminals.webp',
      alt: 'Summary of a dashboard on 50 maritime terminals with synthetic data: the decision not to expand or shift work on the ranking of terminals, because 78 in 100 random shuffles put the slowest and fastest at least as far apart as the real 66.9 hours; three next actions with their numbers, an average movement of 501 hours, 40% more movements since 2021, a histogram of the gap in 5,000 shuffles with the real one marked, and the top findings.',
      width: 1600,
      height: 1446,
    },
    card: {
      src: '/entries/2026-04-maritime-terminals-card.webp',
      alt: 'Six small charts that rank 50 terminals by average duration, on synthetic data. One is real and five are shuffled, and they look alike.',
      width: 1080,
      height: 810,
    },
    links: {
      challenge: 'https://datadna.onyxdata.co.uk/challenges/march-april-2026-datadna-international-maritime-logistics-terminal-efficiency-analytics-challenge/',
      dashboard: '/2026-04-maritime-terminals/dashboard/',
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
      alt: 'Executive overview of a music streaming dashboard on synthetic data, with country, tier and month filters and a switch to exclude fraud-flagged users: the decision to report every number with and without flagged users, who bring $4,032 of MRR a month, two next actions with a rough size, current MRR $8,139, 50.2% of users flagged as fraud, monthly recurring revenue from 2021 to 2024, the top findings and a health scorecard.',
      width: 1600,
      height: 1495,
    },
    card: {
      src: '/entries/2026-05-music-streaming-card.webp',
      alt: 'Share of sessions by hour on synthetic data: 3 to 6 AM stand far above every other hour, with the skip rate below.',
      width: 1080,
      height: 810,
    },
    links: {
      challenge:
        'https://datadna.onyxdata.co.uk/challenges/may-2026-datadna-engagement-subscription-churn-content-performance-analytics-challenge/',
      dashboard: '/2026-05-music-streaming/dashboard/',
    },
  },
];
