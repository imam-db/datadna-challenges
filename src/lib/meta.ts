import type { Entry } from '../types';
import { formatMonth, sortEntries } from './entries';

// Titles, link previews and sitemap (docs/specs/link-previews.md).
// Used by the app, scripts/build-pages.mjs and scripts/og-images.mjs.
export const SITE_URL = 'https://datadna.vvizh.com';
export const SITE_TITLE = 'DataDNA challenges · vvizh.';
export const OG_WIDTH = 1200;
export const OG_HEIGHT = 630;

export interface PageMeta {
  /** Left out when the page keeps the <title> it already has. */
  title?: string;
  description: string;
  /** Path on this site, with slashes at both ends. */
  path: string;
  image: string;
  imageAlt: string;
}

/** Under every image and dashboard: whether the numbers are made up (ADR 0011). */
export const dataNote = (e: Entry) => `${e.data === 'real' ? `Real data: ${e.source}` : 'Synthetic data'}, DataDNA ${formatMonth(e.month)} challenge.`;

export const homeMeta: PageMeta = {
  title: SITE_TITLE,
  description: 'Monthly DataDNA data challenges: one organisation, one business question, one dashboard, and how it was built.',
  path: '/',
  image: '/og/home.jpg',
  imageAlt: 'DataDNA challenges by vvizh.: one dashboard for each challenge.',
};

export function entryMeta(e: Entry): PageMeta & { title: string } {
  return {
    title: `${e.company} · ${formatMonth(e.month)} · ${SITE_TITLE}`,
    description: `${e.finding} ${dataNote(e)}`,
    path: `/${e.id}/`,
    image: `/og/${e.id}.jpg`,
    imageAlt: `${e.company}, ${formatMonth(e.month)}: ${e.finding} ${e.data === 'real' ? 'Real' : 'Synthetic'} data.`,
  };
}

/** The dashboard keeps the title in its own index.html. */
export function dashboardMeta(e: Entry): PageMeta {
  return { ...entryMeta(e), title: undefined, path: `/${e.id}/dashboard/` };
}

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const TITLE = /<title>([^<]*)<\/title>/;

/** Writes a page's tags into its HTML, replacing the title, description and canonical URL already there. */
export function applyMeta(html: string, m: PageMeta): string {
  const own = TITLE.exec(html);
  if (!own || !html.includes('</head>')) throw new Error(`${m.path}: the HTML needs a <title> and a </head>`);
  const title = m.title === undefined ? own[1] : escapeHtml(m.title);
  const url = SITE_URL + m.path;
  const property = (name: string, content: string) => `<meta property="${name}" content="${content}" />`;
  const tags = [
    `<meta name="description" content="${escapeHtml(m.description)}" />`,
    `<link rel="canonical" href="${url}" />`,
    property('og:type', 'website'),
    property('og:site_name', escapeHtml(SITE_TITLE)),
    property('og:title', title),
    property('og:description', escapeHtml(m.description)),
    property('og:url', url),
    property('og:image', SITE_URL + m.image),
    property('og:image:type', 'image/jpeg'),
    property('og:image:width', String(OG_WIDTH)),
    property('og:image:height', String(OG_HEIGHT)),
    property('og:image:alt', escapeHtml(m.imageAlt)),
    '<meta name="twitter:card" content="summary_large_image" />',
  ];
  // Replacements are functions: a finding may hold "$&", which a replacement string would read as a pattern.
  return html
    .replace(/\s*<meta name="description"[^>]*>/g, '')
    .replace(/\s*<link rel="canonical"[^>]*>/g, '')
    .replace(/\s*<meta (?:property="og:|name="twitter:)[^>]*>/g, '')
    .replace(TITLE, () => `<title>${title}</title>`)
    .replace(/\s*<\/head>/, () => `\n${tags.map((t) => `    ${t}`).join('\n')}\n  </head>`);
}

/** Every page of the site, newest entry first. */
export function sitePaths(entries: readonly Entry[]): string[] {
  return ['/', ...sortEntries(entries).flatMap((e) => (e.links.dashboard ? [`/${e.id}/`, e.links.dashboard] : [`/${e.id}/`]))];
}

export function sitemap(entries: readonly Entry[]): string {
  const urls = sitePaths(entries).map((p) => `  <url><loc>${SITE_URL}${p}</loc></url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
}

/** The entry text drawn on its preview image; hashed into public/og/manifest.json to notice an outdated image. */
export const ogSource = (e: Entry) => JSON.stringify([e.month, e.kind, e.company, e.finding]);
