import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { entries } from '../data/entries';
import { validateEntry } from '../lib/entries';

// Integrity of the real content in src/data/entries.ts (docs/specs/gallery.md).
const root = resolve(__dirname, '../..');

describe('entries.ts', () => {
  it.each(entries.map((e) => [e.id, e] as const))('%s follows the content rules', (_id, e) => {
    expect(validateEntry(e)).toEqual([]);
  });

  it('has unique ids', () => {
    const ids = entries.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each(entries.map((e) => [e.id, e] as const))('%s images exist in public/, the card at its stated size', (_id, e) => {
    expect(existsSync(resolve(root, 'public', `.${e.image.src}`))).toBe(true);
    const card = readFileSync(resolve(root, 'public', `.${e.card.src}`));
    // Lossy WebP: 14-bit width and height, 26 bytes into the file.
    const at = card.indexOf('VP8 ') + 14;
    expect([card.readUInt16LE(at) & 0x3fff, card.readUInt16LE(at + 2) & 0x3fff]).toEqual([e.card.width, e.card.height]);
    expect(e.card.width / e.card.height).toBeCloseTo(4 / 3, 2);
  });

  it.each(entries.filter((e) => e.links.dashboard).map((e) => [e.id] as const))(
    '%s dashboard has committed data and no user IDs (ADR 0004)',
    (id) => {
      const data = resolve(root, 'challenges', id, 'dashboard', 'src', 'generated', 'data.json');
      expect(existsSync(data)).toBe(true);
      expect(readFileSync(data, 'utf8')).not.toMatch(/"(creator_)?user_id"/);
    },
  );
});

describe('repository', () => {
  it('commits no dataset files (ADR 0002)', () => {
    const offending: string[] = [];
    const walk = (dir: string) => {
      for (const d of readdirSync(dir, { withFileTypes: true })) {
        if (d.isDirectory() && ['data', 'outputs', 'node_modules'].includes(d.name)) continue; // ignored by git
        const p = resolve(dir, d.name);
        if (d.isDirectory()) walk(p);
        else if (/\.(csv|xlsx|zip|pbix|parquet)$/i.test(d.name)) offending.push(p);
      }
    };
    const challenges = resolve(root, 'challenges');
    if (existsSync(challenges)) walk(challenges);
    walk(resolve(root, 'public'));
    expect(offending).toEqual([]);
  });
});
