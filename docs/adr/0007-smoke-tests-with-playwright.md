# 0007. Smoke tests in a real browser with Playwright

- Status: Accepted
- Date: 2026-12-20

## Context

All tests so far run in jsdom. There ECharts cannot draw (no canvas, no layout), so a chart that renders blank, a tab that throws only in a browser, a missing data file or a page wider than a phone all pass the tests. The site is deployed from `main` by Workers Builds as soon as a commit lands, so the first place such a break would show is the live site.

## Decision

The repo gets Playwright smoke tests (`e2e/`, `playwright.config.ts` at the root) that open the built site, the same `dist/` that is deployed:

- the gallery and its link to the dashboard;
- every dashboard tab: each chart card draws an SVG with marks, no card says "could not be drawn", no console errors;
- the "Table" switch, a country filter from the URL, the data loaded as its own file, and a code size budget;
- no horizontal overflow at phone width.

They run in two projects, desktop and phone width. Locally they use the installed Chrome (no browser download, as in vvizh's ADR 0015); on CI, Playwright's Chromium. CI runs them after `npm run build`. With `BASE_URL` set they run against any address instead, such as the live site after a deploy.

## Options considered

- **More jsdom tests** — cannot see drawing or layout, which is what breaks.
- **Screenshot comparison** — catches more, but fragile with fonts and chart animation; not worth it for a smoke test.
- **Test the live site only** — would only find a break after it is live.

## Consequences

- CI takes longer (browser install and two projects, about a minute more).
- `npm run test:e2e` builds and runs them locally; `BASE_URL=https://datadna.vvizh.com npm run test:e2e:live` checks the live site.
- New dashboards should add their URL to the smoke test.
