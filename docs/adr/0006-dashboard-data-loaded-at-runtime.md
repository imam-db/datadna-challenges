# 0006. Dashboard data is a separate file loaded at runtime

- Status: Accepted
- Date: 2026-12-20

## Context

The May 2026 dashboard imported `src/generated/data.json` straight into its code, so Vite inlined the whole dataset into the one JavaScript bundle: 2.4 MB, of which about 1.5 MB is data. A visitor's browser had to download and parse all of it, as JavaScript, before drawing anything, and any change to the data made the cached code stale too (and the reverse). On a phone that is the slowest part of opening the dashboard.

## Decision

`main.tsx` imports the data file's URL (`./generated/data.json?url`), not its contents. Vite copies it into `assets/` under a content hash, and the page fetches it when it starts, showing "Loading data…" until it arrives and a retry button if it fails. The app itself still receives the whole object (`<App data={…} />`), so no tab or test changes.

The file stays where it is and stays committed (ADR 0004); tests keep importing it directly.

## Options considered

- **Keep it inlined** — simplest, but the cost above stays and grows with each new cube.
- **Copy it into `public/` under a fixed name** — no hash, so a browser or CDN could serve an old file with new code; the hashed asset avoids that.
- **Also split the tabs with `React.lazy`** — most of the remaining code is ECharts, which every tab needs, so the gain is small; and every test that renders a tab would have to wait for it.
- **Split the data per tab** — less to download for one tab, but filters and the fraud switch read across tabs, and the file compresses well (Cloudflare serves it with brotli).

## Consequences

- The code bundle is about a third of its former size, and the data downloads in parallel and is cached apart from the code.
- Opening the dashboard needs two requests instead of one; with the data missing the page shows an error with a retry button, not a blank screen.
- The smoke test (ADR 0007) checks that the data comes as its own file and that the code stays under a size budget.
