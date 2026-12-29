# Architecture Decision Records

Why big decisions were made. Accepted ADRs are not edited; when a decision changes, write a new ADR and mark the old one "Superseded by NNNN". Use [template.md](template.md).

| No | Title | Status | Date |
| --- | --- | --- | --- |
| [0001](0001-static-site-on-workers.md) | Static Vite + React site on Cloudflare Workers, styled like vvizh.com | Accepted | 2026-12-19 |
| [0002](0002-no-datasets-in-repo.md) | Challenge datasets are never committed | Accepted | 2026-12-19 |
| [0003](0003-challenge-dashboards-in-react.md) | Challenge dashboards use the gallery's stack: React, Vite, TypeScript, Tailwind 4 | Accepted (data and publishing superseded by 0004) | 2026-12-19 |
| [0004](0004-published-dashboards-in-the-gallery.md) | Interactive dashboards are built into the gallery site | Accepted | 2026-12-19 |
| [0005](0005-filters-select-users-and-read-cubes.md) | Dashboard filters select users and read additive aggregates | Accepted | 2026-12-19 |
| [0006](0006-dashboard-data-loaded-at-runtime.md) | Dashboard data is a separate file loaded at runtime | Accepted | 2026-12-20 |
| [0007](0007-smoke-tests-with-playwright.md) | Smoke tests in a real browser with Playwright | Accepted | 2026-12-20 |
| [0008](0008-kpi-colour-means-a-judgement.md) | A KPI's colour is a judgement; plain numbers are neutral | Accepted | 2026-12-21 |
| [0009](0009-intervals-and-no-dual-axes.md) | Numbers behind recommendations carry a 95% interval; no chart has two value axes | Accepted | 2026-12-21 |
| [0010](0010-one-meaning-per-chart-colour.md) | A colour in a chart has one meaning | Accepted | 2026-12-23 |
| [0011](0011-real-data-is-labelled.md) | An entry says whether its data is real or synthetic | Accepted | 2026-12-23 |
| [0012](0012-each-page-is-one-file.md) | Each page carries its own code, so a deploy never mixes two versions | Accepted | 2026-12-29 |
