import { existsSync, readdirSync } from 'node:fs';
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

  it.each(entries.map((e) => [e.id, e.image.src] as const))('%s image exists in public/', (_id, src) => {
    expect(existsSync(resolve(root, 'public', `.${src}`))).toBe(true);
  });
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
