// Draws the gallery card images into public/entries/<id>-card.webp with the installed Chrome (docs/specs/card-images.md):
// one chart per dashboard, taken at the size the card shows it, so its text stays readable.
// Run `npm run build`, then `npm run cards`, after changing one of these charts. An id as argument draws only that one.
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { preview } from 'vite';
import { loadSite } from './load-site.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { entries, meta } = await loadSite(root);

/** The tab and the start of the chart's title. */
const CARDS = {
  '2026-12-wealdmere': { tab: 'reset', chart: 'Stores fell' },
  '2026-11-health-systems': { tab: 'electives', chart: 'UK waits kept rising' },
  '2026-10-sunrise-coffee': { tab: 'stores', chart: 'Rent and staffing explain' },
  '2026-05-music-streaming': { tab: 'listening', chart: 'The 3–6 AM sessions come' },
  '2026-04-maritime-terminals': { tab: 'terminals', chart: 'Which of these six is the real ranking?' },
  '2025-12-animal-shelter': { tab: 'summary', chart: 'More young kittens leave alive' },
  '2025-10-consumer-complaints': { tab: 'summary', chart: 'Accounts opened in someone’s name' },
  '2025-09-credit-risk': { tab: 'summary', chart: 'Six profiles avoid defaults' },
};
const width = 360, height = 270, scale = 3;

const only = process.argv[2];
const server = await preview({ root, preview: { port: 4197, strictPort: true }, logLevel: 'error' });
const browser = await chromium.launch({ channel: 'chrome' });
try {
  for (const e of entries.filter((x) => !only || x.id === only)) {
    const card = CARDS[e.id];
    if (!card) throw new Error(`${e.id}: choose its chart in scripts/card-images.mjs`);
    const tab = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale });
    await tab.goto(`http://localhost:4197/${e.id}/dashboard/#${card.tab}`);
    const section = tab.locator('section').filter({ has: tab.getByRole('heading', { name: card.chart, includeHidden: true }) }).last();
    await section.waitFor({ state: 'attached' });
    await tab.evaluate(() => document.querySelectorAll('details').forEach((d) => (d.open = true)));
    // Only the title, the chart and the line about the data stay, filling the picture.
    await section.evaluate((el, note) => {
      const make = (tag, text, css) => Object.assign(document.createElement(tag), { textContent: text, style: css });
      const heading = el.querySelector('h2, h3, h4').textContent;
      const chart = el.querySelector('[role="img"]') ?? el.querySelector('.grid');
      chart.setAttribute('data-card', '');
      const style = make('style', `
        html, body { overflow: hidden !important }
        #card { position: fixed; inset: 0; z-index: 99999; display: flex; flex-direction: column; background: #0c1511; padding: 14px 14px 8px }
        #card h1 { font: 500 14px/1.3 'DM Sans', sans-serif; color: #e8e8e8; margin: 0 0 6px }
        #card footer { font: 9px/1.4 'DM Mono', monospace; color: #a3a3a3; margin-top: 4px }
        #card [role="img"] { height: auto !important; flex: 1; min-height: 0 }
        #card .grid { flex: 1; margin: 0; gap: 8px; grid-template-columns: repeat(3, 1fr) !important; align-content: center }
        #card .grid button { padding: 6px }`, '');
      const box = make('div', '', '');
      box.id = 'card';
      box.append(make('h1', heading, ''), chart, make('footer', note, ''));
      document.head.append(style);
      document.body.append(box);
    }, meta.dataNote(e));
    await tab.evaluate(() => document.fonts.ready);
    await tab.waitForTimeout(2500); // the chart resizes, waits for its font and animates
    const png = (await tab.screenshot()).toString('base64');
    const webp = await tab.evaluate(async (src) => {
      const img = new Image();
      img.src = `data:image/png;base64,${src}`;
      await img.decode();
      const c = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height });
      c.getContext('2d').drawImage(img, 0, 0);
      return c.toDataURL('image/webp', 0.9).split(',')[1];
    }, png);
    writeFileSync(join(root, 'public', 'entries', `${e.id}-card.webp`), Buffer.from(webp, 'base64'));
    console.log(`card-images: ${e.id}-card.webp ${width * scale}×${height * scale}`);
    await tab.close();
  }
} finally {
  await browser.close();
  await server.close();
}
