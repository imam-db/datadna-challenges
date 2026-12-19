import type { Entry } from '../types';

// Every DataDNA challenge shown on datadna.vvizh.com. Order does not matter: the gallery sorts by month.
// Rules (checked by src/__tests__/entries.test.ts, see docs/specs/gallery.md):
// - 'entry' only if submitted before the deadline, and it needs links.post or links.datadna
// - images live in public/entries/, keep the "Synthetic data, DataDNA …" footer, and alt says "synthetic"
// - no dataset files in this repo (ADR 0002)
export const entries: Entry[] = [];
