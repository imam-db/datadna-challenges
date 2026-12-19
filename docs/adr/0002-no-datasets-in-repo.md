# 0002. Challenge datasets are never committed

- Status: Accepted
- Date: 2026-12-19

## Context

Each DataDNA challenge comes with a synthetic dataset (CSV files in a ZIP, sometimes 20 MB or more). The challenge pages give no licence for the data and only say it can be downloaded to practise. This repo is public.

## Decision

- Datasets stay out of git: `challenges/*/data/`, `*.zip` and `*.pbix` are in `.gitignore`, and a test fails if a `.csv`, `.xlsx`, `.zip`, `.pbix` or `.parquet` file appears under `challenges/` (outside `data/`) or `public/`.
- Each challenge folder links to its challenge page, where the data can be downloaded.
- Small derived outputs (aggregates, charts) may be committed as JSON or images; derived CSVs are converted or left out.

## Options considered

- **Commit the data:** makes the analysis reproducible from a clone, but republishes data with no stated licence.
- **Git LFS:** same licence problem, plus storage limits.

## Consequences

- Reproducing an analysis needs the dataset downloaded first; each challenge's `BRIEF.md` says where.
- `.pbix` files are not committed (they embed the data); a report is shared as a published link or images instead.
