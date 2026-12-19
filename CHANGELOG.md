# Changelog

All notable changes to datadna-challenges. Newest first.

| Date | PR / Commit | Change | Spec / ADR |
| --- | --- | --- | --- |
| 2026-12-19 | live dashboard | May 2026 dashboard live at `/2026-05-music-streaming/dashboard/`, built into the gallery site from committed aggregate data; the entry page links to it | [ADR 0004](docs/adr/0004-published-dashboards-in-the-gallery.md), [Spec](docs/specs/gallery.md) |
| 2026-12-19 | Workers Builds | Workers Builds connected: every push to `main` builds and deploys, other branches get previews | [ADR 0001](docs/adr/0001-static-site-on-workers.md) |
| 2026-12-19 | go live | Live at `datadna.vvizh.com`: custom domain in `wrangler.jsonc`, first deploy with wrangler. History rewritten to drop co-author trailers | [ADR 0001](docs/adr/0001-static-site-on-workers.md) |
| 2026-12-19 | May 2026 dashboard | May 2026 dashboard rebuilt and finished in React like the gallery; first gallery entry: May 2026 as practice | [ADR 0003](docs/adr/0003-challenge-dashboards-in-react.md), [Spec](docs/specs/gallery.md) |
| 2026-12-19 | May 2026 status | May 2026 recorded as practice (not submitted before 24 May) | [Spec](docs/specs/gallery.md) |
| 2026-12-19 | May 2026 work | May 2026 music streaming work moved in: findings, Python scripts, unfinished dashboard with its spec; no datasets or script outputs | [ADR 0002](docs/adr/0002-no-datasets-in-repo.md) |
| 2026-12-19 | initial commit | Repo set up: gallery and entry pages, entry data model with content rules and tests, CI, Workers config; no entries yet | [Spec](docs/specs/gallery.md), [ADR 0001](docs/adr/0001-static-site-on-workers.md), [ADR 0002](docs/adr/0002-no-datasets-in-repo.md) |

## 2026-12-19: live dashboard

### Added
- `scripts/build-dashboards.mjs`: `npm run build` now also builds every dashboard with committed data into `dist/<id>/dashboard/`.
- `links.dashboard` on entries (must be `/<id>/dashboard/`); the entry page shows an "Open the dashboard" button and its image links there.
- ADR 0004; tests for the dashboard path rule, the button, and committed data without user IDs.

### Changed
- The May 2026 dashboard's `src/generated/data.json` is committed (aggregates only); `build-data.mjs` drops user ID columns such as `creator_user_id`, and the dashboard has `npm run build:published`, which skips the data step.
- ADR 0003 marked as partly superseded by 0004; BRIEF, README, roadmap and spec updated.

## 2026-12-19: Workers Builds

### Changed
- Cloudflare Workers Builds is connected to this repo: pushes to `main` run `npm run build` and `npx wrangler deploy`; other branches get preview builds. README and roadmap no longer describe manual deploys.
- README notes that builds need the Cloudflare GitHub App to have access to this repo; the first push after connecting started no build until the repo was added there.

## 2026-12-19: go live

### Added
- `wrangler.jsonc` routes `datadna.vvizh.com` as a custom domain; the site was deployed with `npx wrangler deploy` and is live.

### Changed
- README and roadmap: how to deploy by hand until Workers Builds is connected.
- Commit history rewritten to remove `Co-Authored-By` trailers, so the repo lists only its owner as contributor. File contents are unchanged.

## 2026-12-19: May 2026 dashboard and first entry

### Added
- First gallery entry: May 2026 music streaming, `practice`, with the dashboard's Executive tab as its image (`public/entries/2026-05-music-streaming.webp`, 1600×1040, 110 KB).
- ADR 0003: challenge dashboards use the gallery's stack.

### Changed
- `challenges/2026-05-music-streaming/dashboard/` rebuilt in Vite + React + TypeScript + Tailwind 4 with ECharts from npm: all six tabs, filter bar with chips, hash-synced tabs, empty and error states per chart, "why this matters" notes, narratives from `findings.md`. The finished vanilla logic was ported to TypeScript; the old JS, `template.html` and the planned Python build were removed. 208 tests.
- Its data comes from `scripts/build-data.mjs`, which writes the git-ignored `src/generated/data.json`; per-user outputs reach the app only as aggregates.
- `.gitignore`: dashboards' `src/generated/`.

### Fixed
- Filter menus close on Escape even when focus is on a checkbox inside them.

## 2026-12-19: May 2026 work

### Added
- `challenges/2026-05-music-streaming/`: `BRIEF.md` (the brief in my own words, with the challenge link and how to reproduce), `analysis/findings.md`, six pandas scripts and `requirements.txt`, and the unfinished dashboard (`src/`, tests, spec). Copied from a local folder; the CSVs, the original brief and data dictionary, and the script outputs were left out.

### Changed
- `analysis/outputs/` in challenge folders is ignored by git; the no-dataset test skips `data/`, `outputs/` and `node_modules/`.
- Vitest runs only `src/` tests, so a challenge's own project does not run with the site's.

## 2026-12-19: initial commit

### Added
- Home page with a card per entry (newest first) and an entry page at `/<id>/` with question, finding, image, tools and links.
- `Entry` type and `validateEntry`: id and month format, length limits, "synthetic" in alt text, `entry` needs a post or DataDNA link, scores only on submitted entries with a DataDNA link.
- Tests: content rules on real entries, image files exist, no dataset files in the repo, property tests for validation and sorting, page tests.
- GitHub Actions CI (test and build), `wrangler.jsonc` for Workers Builds, `.gitignore` for challenge data.
- Docs: README, spec, ADR 0001–0002, roadmap.
