# DataDNA challenges

My entries to the monthly [DataDNA](https://datadna.onyxdata.co.uk/) data challenges by Onyx Data, shown at **[datadna.vvizh.com](https://datadna.vvizh.com/)** and linked from the Series section of [vvizh.com](https://vvizh.com/).

Each month DataDNA publishes an organisation, mostly a fictional one, a dataset, and the questions its leaders want answered. Each entry here has the question, the dashboard, the main finding, and the work behind it.

**Data is synthetic unless an entry says it is real** ([ADR 0011](docs/adr/0011-real-data-is-labelled.md)). The datasets are not in this repo (see [ADR 0002](docs/adr/0002-no-datasets-in-repo.md)); download them from each challenge page.

## Layout

| Path | What |
| --- | --- |
| `src/data/entries.ts` | One object per challenge: the only content the site reads |
| `public/entries/` | Dashboard images, `YYYY-MM-<company>.webp` |
| `challenges/YYYY-MM-<company>/` | Brief, analysis and report notes per challenge ([layout](challenges/README.md)) |
| `docs/` | [Spec](docs/specs/gallery.md), [ADRs](docs/adr/README.md), [roadmap](docs/roadmap.md) |

## Adding an entry

1. Put the work in `challenges/YYYY-MM-<company>/`; keep the dataset in its `data/` folder (ignored by git).
2. Export the dashboard image as WebP, at most 1600 px wide, with the footer that says what the data is ("Synthetic data, DataDNA …" or "Real data: <source>, DataDNA …"), into `public/entries/`.
3. Add the entry to `src/data/entries.ts`, with `data: 'synthetic'` or `data: 'real'` and its `source`. Use `kind: 'practice'` if it was not submitted before the deadline.
   To publish an interactive dashboard, commit its `dashboard/src/generated/data.json` (aggregates only, no user IDs) and set `links.dashboard: '/<id>/dashboard/'`; `npm run build` builds it into `dist/<id>/dashboard/` ([ADR 0004](docs/adr/0004-published-dashboards-in-the-gallery.md)).
4. Run `npm run og` to draw the link preview image into `public/og/` (needs Chrome installed; also after changing an entry's text or image).
5. `npm test` checks the content rules; then update `CHANGELOG.md`.

## Commands

```sh
npm install
npm run dev     # http://localhost:5173
npm test        # Vitest: content rules, property tests, pages
npm run build   # tsc, vite build to ./dist, dashboards, then page tags and sitemap
npm run og      # draw the link preview images
npm run test:e2e   # build, then Playwright smoke tests in the installed Chrome (ADR 0007)
BASE_URL=https://datadna.vvizh.com npm run test:e2e:live   # the same against the live site
```

Deployed by Cloudflare Workers Builds on every push to `main` (`npm run build`, then `npx wrangler deploy`); pull request branches get preview builds. Builds only start if the "Cloudflare Workers and Pages" GitHub App has access to this repo (GitHub settings, Applications, Repository access). `wrangler.jsonc` attaches the `datadna.vvizh.com` custom domain ([ADR 0001](docs/adr/0001-static-site-on-workers.md)).
