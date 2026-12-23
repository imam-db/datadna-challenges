# Spec: DataDNA challenge gallery

- Status: Implemented without entries (2026-12-19)
- Origin: vvizh ADR 0013 and its spec `docs/specs/datadna-challenges.md` (portfolio repo, in Indonesian). This spec may add detail to those minimum requirements but must not loosen them.

## Goal

Show each monthly DataDNA challenge as evidence of analysis: the business question, the dashboard, the main finding, and how it was built. Every entry can be checked through its LinkedIn post or DataDNA entry.

## About DataDNA

- One challenge a month: a fictional company, a synthetic dataset, and business questions. Example, December 2026: Wealdmere Group, a UK home retailer; did the April 2025 store rota and pay reset work, where are people being lost, what should the 2027 people plan prioritise.
- The submission is **one image**, posted on LinkedIn with #dataDNA, plus an entry form. The image must carry the footer *"Synthetic data, DataDNA <Month> <Year> challenge."*
- Entries get an AI score of 1–5 for storytelling, design, technical and insights, shown on the public DataDNA profile.
- Challenge pages state no licence for the data.

## Pages

### Home `/`

- Short header: what DataDNA is in one or two sentences; a link back to `vvizh.com/#content-series`.
- A grid of cards, newest month first; "No entries yet." when empty.
- Each card: one chart from the dashboard ([card images](card-images.md); links to the entry page), month, Entry/Practice label, `<Company> · <topic>` as the title, the question (muted), the finding, and tools.

### Entry `/<id>/`

- Back link, month, label, title.
- The question and "What the data said" side by side.
- Full-width image, linking to the interactive dashboard when there is one, otherwise to the image file.
- Tools; the DataDNA score only when allowed (see rules).
- Links, those present only: Open the dashboard (same tab), LinkedIn post, DataDNA entry, Open the report, How it was built (the `challenges/<id>` folder on GitHub), The challenge.

### Dashboard `/<id>/dashboard/`

The challenge's React dashboard, built into `dist/<id>/dashboard/` by `scripts/build-dashboards.mjs`; tabs use the URL hash.

### Not found

Any other path: a short message and a link home.

### Every page

Its own title, link preview and canonical URL in the HTML as served ([spec](link-previews.md)).

Footer: data is synthetic unless an entry says it is real (ADR 0011), from DataDNA challenges by Onyx Data, with links to DataDNA and vvizh.com.

## Data model

`src/types.ts`, `Entry`:

| Field | Rule |
| --- | --- |
| `id` | `YYYY-MM-<company>`, lowercase and hyphens; also the URL and the `challenges/` folder name |
| `program` | `'datadna'` |
| `month` | `YYYY-MM`, the challenge month |
| `company`, `topic` | Not empty |
| `question` | 1–140 characters |
| `finding` | 1–160 characters; its numbers must be visible in the image |
| `tools` | At least one |
| `kind` | `entry` (submitted before the deadline) or `practice` |
| `image`, `card` | `src` under `/entries/` and the file exists; `alt` says "synthetic" or "real", as `data` does (ADR 0011); positive `width`/`height`; `card` is 4:3 |
| `links.challenge` | Required, on `datadna.onyxdata.co.uk` |
| `links.post`, `links.datadna`, `links.report` | Optional; an `entry` needs `post` or `datadna` |
| `links.dashboard` | Optional; exactly `/<id>/dashboard/`, served from this site ([ADR 0004](../adr/0004-published-dashboards-in-the-gallery.md)) |
| `score` | Optional; only with `kind: 'entry'` and `links.datadna`; whole numbers 1–5 |

## Content rules

- `entry` only for work submitted before the deadline. Later work is `practice` and never shows a score.
- No "winner" or "top" unless DataDNA says so on a public page that is linked.
- Datasets are never committed (ADR 0002).
- Images keep the "Synthetic data…" or "Real data: <source>…" footer; WebP, at most 1600 px wide.
- No Onyx Data or DataDNA logos; text links only. Fictional company names from the brief may be used.
- Findings are facts from the data ("Leavers in the first 90 days fell from 31% to 22% after the reset"), not claims about skills.

## Tests

- `entries.test.ts`: `validateEntry` returns no errors for each real entry; ids unique; image files exist; no dataset files under `challenges/` (outside `data/`) or `public/`.
- `lib.property.test.ts` (fast-check): every generated valid entry passes; removing post and DataDNA links from an `entry` fails; scores on practice fail; alt without "synthetic" fails; long questions fail; a dashboard path other than `/<id>/dashboard/` fails; sorting is newest first and keeps every entry.
- `App.test.tsx`: routing, empty state, card content and label, entry page links and no score on practice, dashboard button only when there is a dashboard, not found, synthetic footer.
- `entries.test.ts`: real entries follow the rules, images exist, a published dashboard has committed data without user IDs, no dataset files in the repo.

## Done when

- [x] Pages, data model, rules and tests; `npm test` and `npm run build` pass; CI on GitHub
- [x] At least one entry with its image (May 2026)
- [x] Live at `datadna.vvizh.com`
- [x] Linked from vvizh.com Series
- [x] May 2026 dashboard live at `/2026-05-music-streaming/dashboard/` (ADR 0004)
