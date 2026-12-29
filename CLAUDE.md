# datadna-challenges

Gallery of my DataDNA monthly challenge entries at datadna.vvizh.com. Vite + React + TypeScript + Tailwind 4, static on Cloudflare Workers (`wrangler.jsonc`). Public repo: code, comments, docs and commits in English.

## Commands

- `npm run dev`, `npm test` (Vitest + fast-check), `npm run build` (gallery, dashboards, page titles, then `scripts/inline-code.mjs` puts each page's code inside it; no `import()`, ADR 0012)
- `npm run og` redraws the link preview images in `public/og/` after a change to an entry's text or gallery image (docs/specs/link-previews.md)
- `npm run test:e2e` (build, then Playwright smoke tests in `e2e/`, ADR 0007); `BASE_URL=… npm run test:e2e:live` against a deployed site
- Dashboard unit tests run in their own folder: `cd challenges/2026-05-music-streaming/dashboard && npm test`

## Content rules (docs/specs/gallery.md)

- Content lives only in `src/data/entries.ts` and `public/entries/`; `validateEntry` in `src/lib/entries.ts` enforces the rules and the tests run it on every entry.
- `kind: 'entry'` only if submitted before the deadline, with `links.post` or `links.datadna`; otherwise `practice`, never with a score.
- Never commit datasets (`challenges/*/data/` is ignored; ADR 0002). Images keep the "Synthetic data, DataDNA …" footer.
- No Onyx Data or DataDNA logos; text links only.

## Documentation

- Every commit updates `CHANGELOG.md`.
- Decisions that are hard to undo get a new ADR in `docs/adr/` (accepted ADRs are not edited; write a new one and mark the old "Superseded by NNNN").
- Medium or larger features get a spec in `docs/specs/` first; status in `docs/roadmap.md`.
