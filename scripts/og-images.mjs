// Draws the 1200×630 link preview images into public/og/ with the installed Chrome (docs/specs/link-previews.md).
// Run `npm run og` after changing an entry's text or gallery image, and commit the result.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { loadSite } from './load-site.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'public', 'og');
const { entries, meta, lib } = await loadSite(root);
const { OG_WIDTH: width, OG_HEIGHT: height } = meta;

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const imageOf = (e) => readFileSync(join(root, 'public', e.image.src));
const shot = (e, style) =>
  `<div class="shot" style="background-image:url(data:image/webp;base64,${imageOf(e).toString('base64')});${style}"></div>`;

const page = (kicker, title, text, note, shots) => `<!doctype html><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400&family=DM+Mono&family=DM+Serif+Display&display=block" rel="stylesheet">
<style>
  * { box-sizing: border-box; margin: 0 }
  body { width: ${width}px; height: ${height}px; overflow: hidden; background: #060d0a; color: #e8e8e8; font-family: 'DM Sans', sans-serif; position: relative }
  .text { position: absolute; inset: 0 auto 0 0; width: 600px; padding: 52px 40px 44px 56px; display: flex; flex-direction: column }
  .kicker { font: 20px 'DM Mono', monospace; color: #39ff8f; text-transform: uppercase; letter-spacing: .04em }
  h1 { font: 400 50px/1.12 'DM Serif Display', serif; margin: 20px 0 22px }
  p { font-size: 29px; line-height: 1.36 }
  .note { margin-top: auto; font: 17px/1.5 'DM Mono', monospace; color: #a3a3a3 }
  .shot { position: absolute; border: 1px solid #ffffff2e; border-radius: 12px; background-size: cover; background-position: left top; box-shadow: 0 20px 60px #000 }
</style>
<div class="text"><div class="kicker">${esc(kicker)}</div><h1>${esc(title)}</h1><p>${esc(text)}</p><div class="note">${esc(note)}<br>datadna.vvizh.com</div></div>${shots}`;

const list = lib.sortEntries(entries);
const stack = list.slice(0, 3).reverse();
const cards = [
  ['home', page('Data challenges', 'DataDNA challenges', 'One fictional company, one business question and one dashboard each month.', 'Synthetic data.',
    stack.map((e, i) => shot(e, `width:640px;height:400px;left:${620 + 50 * (stack.length - 1 - i)}px;top:${50 + 90 * i}px`)).join(''))],
  ...list.map((e) => [e.id, page(`${lib.formatMonth(e.month)} · ${e.kind}`, e.company, e.finding, meta.syntheticNote(e),
    // The dashboard's top left corner, larger than the space so its big numbers stay readable.
    shot(e, 'width:1000px;height:850px;left:624px;top:56px'))]),
];

mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const tab = await browser.newPage({ viewport: { width, height } });
  for (const [name, html] of cards) {
    await tab.setContent(html, { waitUntil: 'networkidle' });
    const problem = await tab.evaluate(async () => {
      for (const f of ['50px "DM Serif Display"', '29px "DM Sans"', '20px "DM Mono"']) {
        if (!(await document.fonts.load(f)).length) return `font ${f} did not load`;
      }
      const box = document.querySelector('.text');
      return box.scrollHeight > box.clientHeight ? 'the text does not fit' : null;
    });
    if (problem) throw new Error(`${name}: ${problem}`);
    await tab.screenshot({ path: join(out, `${name}.jpg`), type: 'jpeg', quality: 88 });
    console.log(`og-images: ${name}.jpg`);
  }
} finally {
  await browser.close();
}

const hash = (e) => createHash('sha256').update(meta.ogSource(e)).update(imageOf(e)).digest('hex');
writeFileSync(join(out, 'manifest.json'), `${JSON.stringify(Object.fromEntries(list.map((e) => [e.id, hash(e)])), null, 2)}\n`);
