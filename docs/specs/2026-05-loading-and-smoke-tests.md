# Spec: May 2026 dashboard, data loaded separately and smoke tests

- Status: Implemented (2026-12-20)
- Applies to: `challenges/2026-05-music-streaming/dashboard/`, `e2e/`, CI
- Decisions: [ADR 0006](../adr/0006-dashboard-data-loaded-at-runtime.md), [ADR 0007](../adr/0007-smoke-tests-with-playwright.md)

## Goal

Open the dashboard faster on a phone, and catch a broken chart or tab before or right after it goes live, not when someone visits.

## Design

### Loading the data

- `main.tsx` imports `./generated/data.json?url`; Vite emits the file as a hashed asset (`assets/data-<hash>.json`).
- A small `DataLoader` component fetches it, then renders `<App data={…} />`. Until then it shows "Loading data…" (`role="status"`); on a failed request or bad JSON, "The data could not be loaded." (`role="alert"`) with a "Try again" button.
- `App` and its tests are unchanged: they get the object as before.
- The Vite chunk warning limit goes back to its default, since the bundle no longer carries the data.

### Smoke tests

At the repo root, `playwright.config.ts` and `e2e/smoke.spec.ts`, run against `vite preview` of the built `dist/` (or `BASE_URL`):

| Test | Checks |
| --- | --- |
| Gallery | the page loads, the May 2026 entry links to its dashboard |
| Each of the seven tabs | every chart card has an SVG with drawn marks; no "could not be drawn"; no console errors or failed requests |
| Data file | the data comes from its own `data-*.json` request; the code the page loads stays under 1.2 MB |
| Table switch | a chart switches to a table with rows and back |
| URL filter | `?country=FR` makes the Executive MRR KPI $944 (all users: $8,139) |
| Phone width | each tab is no wider than the screen (desktop project skips this) |

Two projects, desktop (1280 × 800) and phone (390 × 844). Locally the installed Chrome (`channel: 'chrome'`), on CI Playwright's Chromium.

Scripts (root `package.json`): `test:e2e` builds and runs; `test:e2e:live` runs against `BASE_URL` without building. CI adds `npx playwright install --with-deps chromium` and `npx playwright test` after the build.

## Tests

- App unit tests: the loader shows the status line, renders the app when the fetch resolves, and shows the alert and retries when it fails.
- The smoke tests above, locally, on CI and once against the live site after deploy.

## Done when

- The dashboard's code bundle is about a third of before; the data is its own file.
- The smoke tests pass locally, on CI and against datadna.vvizh.com.
