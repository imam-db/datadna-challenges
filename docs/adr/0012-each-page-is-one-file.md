# 0012. Each page carries its own code

- Status: Accepted
- Date: 2026-12-29

## Context

Every push to `main` deploys the site. For about a minute after a deploy, Cloudflare's servers answer with a mix of the old and the new version ([Cloudflare's description](https://developers.cloudflare.com/workers/versions-and-deployments/version-skew/)). File names in `assets/` change with their content, so a page from one version can ask for a file that only the other version has. The code does not load and the page stays blank, without a message.

This was seen on the sister site vvizh.com on 2026-12-29: during one deploy, 4 pages with separate files stayed blank, and 171 of 171 pages with their code inside opened.

## Decision

- `scripts/inline-code.mjs`, the last step of `npm run build`, puts the JavaScript and CSS of every page (the gallery, the entries and the dashboards) inside its `index.html` and removes the separate files.
- The script goes at the end of `<body>`, after the tags that link previews read.
- The build fails if a page's code would load more code later, or if a code file is left over.
- Dashboard data stays a separate file ([ADR 0006](0006-dashboard-data-loaded-at-runtime.md)). Its name changes only when the data does, and the dashboard shows a "Try again" button if it does not arrive.

## Options considered

- **Reload the page when a file is missing** — tried on another site: of 8 pages that were hit, 4 still failed after two reloads, because every file has to come from the same version by chance.
- **Upload the new files first, then the pages** — Cloudflare's advice, but the build would have to keep the previous release's files.
- **A Vite plugin in each project** — the same code in nine configurations; one step at the end covers them all.

## Consequences

- A page opens with one request for its code. The gallery and the entry pages no longer share a cached script: opening one directly downloads about 79 kB (compressed) each time the site has changed.
- `React.lazy` and `import()` cannot be used without replacing this decision.
- A deploy that changes a dashboard's data can still show "Try again" for a short time.
- Visitors who open the site during the deploy that brings this change can still see a blank page once.

## Correction (2026-12-29)

"Each time the site has changed" in the consequences is wrong. Checked on the live site: Cloudflare sends no version tag (ETag) with HTML pages, so **every visit downloads the whole page**: about 80 kB compressed for the gallery and the entry pages, and about 270 to 310 kB for a dashboard. The separate code files had such a tag and were not downloaded again while unchanged.

The decision stands: the extra download is a smaller problem than a blank page.
