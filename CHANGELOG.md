# Changelog

All notable changes to datadna-challenges. Newest first.

| Date | PR / Commit | Change | Spec / ADR |
| --- | --- | --- | --- |
| 2026-12-19 | May 2026 status | May 2026 recorded as practice (not submitted before 24 May) | [Spec](docs/specs/gallery.md) |
| 2026-12-19 | May 2026 work | May 2026 music streaming work moved in: findings, Python scripts, unfinished dashboard with its spec; no datasets or script outputs | [ADR 0002](docs/adr/0002-no-datasets-in-repo.md) |
| 2026-12-19 | initial commit | Repo set up: gallery and entry pages, entry data model with content rules and tests, CI, Workers config; no entries yet | [Spec](docs/specs/gallery.md), [ADR 0001](docs/adr/0001-static-site-on-workers.md), [ADR 0002](docs/adr/0002-no-datasets-in-repo.md) |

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
