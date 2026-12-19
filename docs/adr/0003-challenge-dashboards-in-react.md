# 0003. Challenge dashboards use the gallery's stack: React, Vite, TypeScript, Tailwind 4

- Status: Accepted; the part on data and publishing is superseded by [0004](0004-published-dashboards-in-the-gallery.md)
- Date: 2026-12-19

## Context

The May 2026 dashboard (`challenges/2026-05-music-streaming/dashboard/`) was started as vanilla JavaScript with ECharts, Tailwind and Papa Parse from CDNs, and a Python script that inlines the data and the code into one HTML file. About a third of it was done (utilities, state, filters, router, and their tests).

The gallery site at the repo root uses Vite, React 19, TypeScript, Tailwind 4 and Vitest ([ADR 0001](0001-static-site-on-workers.md)). The owner wants one stack across the repo.

## Decision

- Challenge dashboards that are built as web apps use the same stack as the gallery: Vite + React + TypeScript + Tailwind 4 (with the gallery's design tokens), Vitest + fast-check + Testing Library. Charts use `echarts` from npm, not a CDN.
- Each dashboard stays its own project inside its challenge folder (its own `package.json`), so the gallery's build and tests do not depend on it.
- A dashboard's data comes from a script that reads the challenge's `analysis/outputs/` and writes `src/generated/` (git-ignored, like the outputs; [ADR 0002](0002-no-datasets-in-repo.md)). The built `dist/` is not committed either. What the gallery publishes is the exported image.
- The finished pure logic from the vanilla version (formatters, parser, filter state and rules, router) is ported to TypeScript with its tests.

## Options considered

- **Keep vanilla JS with CDNs:** works offline as one file, but it is a second set of habits and has no type checking.
- **Build dashboards into the gallery site:** one deploy, but the data would have to be committed, which ADR 0002 rules out.

## Consequences

- One stack to know, and gallery components or tokens can be copied across.
- A dashboard needs `npm install` and `npm run data` before it runs; it is no longer a single file to open.
- The dashboard spec in `dashboard/spec/` still describes the vanilla design; its task list notes the change.
