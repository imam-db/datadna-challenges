# 0004. Interactive dashboards are built into the gallery site

- Status: Accepted
- Date: 2026-12-19

## Context

The gallery showed only an image of each dashboard. The May 2026 dashboard is a working React app (ADR 0003), but it reads `src/generated/data.json`, which was git-ignored and built from script outputs that depend on the dataset. Workers Builds only sees what is in git, so it could not build the dashboard. The owner decided the dashboard should be live.

## Decision

- A challenge dashboard can be published at `/<id>/dashboard/` on datadna.vvizh.com. The entry sets `links.dashboard` to that path, and the entry page links to it.
- Its `src/generated/data.json` is committed. It holds aggregates only (totals, rates, monthly series, and per-track, per-artist and per-playlist summaries); `build-data.mjs` never copies per-user files and drops user ID fields such as `creator_user_id`. This stays within ADR 0002, which allows small derived outputs as JSON.
- `npm run build` at the root builds the gallery, then `scripts/build-dashboards.mjs` builds every dashboard that has committed data, with `npm run build:published` (no data step), into `dist/<id>/dashboard/`.
- Regenerating the data still needs the dataset (`npm run data` in the dashboard folder); the result is reviewed before it is committed.

## Options considered

- **Image only:** simplest, but hides the interactive work the dashboard was built for.
- **Deploy dashboards by hand from a local build:** keeps the data out of git, but breaks deploy on push and cannot be reproduced from a clone.
- **A separate Worker per dashboard:** more configuration and domains for no gain over a subfolder.

## Consequences

- The aggregates are public. Each new dashboard's data must be checked for per-user rows before it is committed.
- Builds take longer: each dashboard installs its own dependencies (`npm ci`) during the root build.
- A test checks that `links.dashboard`, when set, is `/<id>/dashboard/` and that the dashboard folder has committed data.
