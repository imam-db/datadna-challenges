import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { entries } from '../data/entries';
import { OG_HEIGHT, OG_WIDTH, applyMeta, dashboardMeta, entryMeta, homeMeta, ogSource, sitemap, sitePaths } from '../lib/meta';
import { sample } from './fixtures';

// Titles, link previews and sitemap (docs/specs/link-previews.md).
const root = resolve(__dirname, '../..');
const pub = (path: string) => readFileSync(resolve(root, 'public', `.${path}`));
const indexHtml = readFileSync(resolve(root, 'index.html'), 'utf8');
const parse = (html: string) => new DOMParser().parseFromString(html, 'text/html');

/** The value of a tag that must be in the head exactly once. */
function value(doc: Document, selector: string) {
  const found = doc.head.querySelectorAll(selector);
  expect(found).toHaveLength(1);
  return found[0].getAttribute('content') ?? found[0].getAttribute('href');
}

describe('applyMeta', () => {
  it('gives an entry page its own title, canonical URL and image, once each', () => {
    const doc = parse(applyMeta(indexHtml, entryMeta(sample)));
    expect(doc.title).toBe('Wealdmere Group · December 2026 · DataDNA challenges · vvizh.');
    expect(value(doc, 'link[rel="canonical"]')).toBe('https://datadna.vvizh.com/2026-12-wealdmere/');
    expect(value(doc, 'meta[property="og:url"]')).toBe('https://datadna.vvizh.com/2026-12-wealdmere/');
    expect(value(doc, 'meta[property="og:image"]')).toBe('https://datadna.vvizh.com/og/2026-12-wealdmere.jpg');
    expect(value(doc, 'meta[name="description"]')).toBe(`${sample.finding} Synthetic data, DataDNA December 2026 challenge.`);
    expect(doc.querySelector('#root')).not.toBeNull();
  });

  it('says that real data is real, and whose it is', () => {
    const real = { ...sample, data: 'real' as const, source: 'City shelter' };
    expect(entryMeta(real).description).toBe(`${sample.finding} Real data: City shelter, DataDNA December 2026 challenge.`);
    expect(entryMeta(real).imageAlt).toMatch(/ Real data\.$/);
  });

  it('keeps the title of a dashboard', () => {
    const html = '<html><head><title>Pay &amp; people</title></head><body></body></html>';
    const doc = parse(applyMeta(html, dashboardMeta(sample)));
    expect(doc.title).toBe('Pay & people');
    expect(value(doc, 'meta[property="og:title"]')).toBe('Pay & people');
    expect(value(doc, 'link[rel="canonical"]')).toBe('https://datadna.vvizh.com/2026-12-wealdmere/dashboard/');
  });

  it('keeps special characters as text', () => {
    const e = { ...sample, company: 'A "B" <C> & D', finding: "MRR is $8,139, $& and $' stay." };
    const doc = parse(applyMeta(indexHtml, entryMeta(e)));
    expect(doc.title).toMatch(/^A "B" <C> & D · /);
    expect(value(doc, 'meta[property="og:description"]')).toContain(e.finding);
  });

  it('gives the same result when run twice', () => {
    const once = applyMeta(indexHtml, homeMeta);
    expect(applyMeta(once, homeMeta)).toBe(once);
  });

  it('refuses HTML it cannot place the tags in', () => {
    expect(() => applyMeta('<html></html>', homeMeta)).toThrow(/title/);
  });
});

describe('index.html', () => {
  it('has the same title and description as the home page meta', () => {
    const doc = parse(indexHtml);
    expect(doc.title).toBe(homeMeta.title);
    expect(value(doc, 'meta[name="description"]')).toBe(homeMeta.description);
  });
});

describe('sitemap', () => {
  it('lists home, entries and dashboards, and robots.txt points to it', () => {
    const xml = sitemap(entries);
    for (const e of entries) {
      expect(xml).toContain(`<loc>https://datadna.vvizh.com/${e.id}/</loc>`);
      if (e.links.dashboard) expect(xml).toContain(`<loc>https://datadna.vvizh.com${e.links.dashboard}</loc>`);
    }
    expect(pub('/robots.txt').toString()).toContain('Sitemap: https://datadna.vvizh.com/sitemap.xml');
  });

  it('leaves out the dashboard of an entry without one', () => {
    expect(sitePaths([{ ...sample, links: { ...sample.links, dashboard: undefined } }])).toEqual(['/', '/2026-12-wealdmere/']);
  });
});

/** Width and height from a JPEG's start-of-frame segment. */
function jpegSize(b: Buffer) {
  for (let i = 2; i < b.length; i += 2 + b.readUInt16BE(i + 2)) {
    if (b[i + 1] >= 0xc0 && b[i + 1] <= 0xc2) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
  }
  throw new Error('no JPEG size found');
}

describe('preview images', () => {
  it.each(['home', ...entries.map((e) => e.id)])('%s is a 1200×630 JPEG', (name) => {
    expect(jpegSize(pub(`/og/${name}.jpg`))).toEqual([OG_WIDTH, OG_HEIGHT]);
  });

  it('match the entries; if not, run `npm run og`', () => {
    const hash = (e: (typeof entries)[number]) =>
      createHash('sha256').update(ogSource(e)).update(pub(e.card.src)).digest('hex');
    expect(JSON.parse(pub('/og/manifest.json').toString())).toEqual(Object.fromEntries(entries.map((e) => [e.id, hash(e)])));
  });
});
