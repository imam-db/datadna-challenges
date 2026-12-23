# Link previews, titles and sitemap per page

Status: done (2026-12-22). Applies to the gallery, the entry pages and the dashboards.

## Goal

A link to any page shows that page's own title, finding and image on LinkedIn and in chat apps, and search engines can find every page. Until now an entry page was the home page's HTML until JavaScript ran, so crawlers saw the home title and a canonical URL pointing to the home page; dashboards had a title but no description or image.

## Design

- `src/lib/meta.ts` (pure functions) builds the title, description, canonical URL and image of each page from `entries.ts`, writes them into an HTML file, and builds the sitemap. `App.tsx` uses the same titles.
- `scripts/build-pages.mjs` runs last in `npm run build`. It writes the home tags into `dist/index.html`, creates `dist/<id>/index.html` for each entry, adds tags to `dist/<id>/dashboard/index.html` (keeping its own `<title>`), and writes `dist/sitemap.xml`. It stops the build if a page is missing or a tag cannot be placed. TypeScript is loaded through Vite, so it does not depend on the Node version.
- Tags: `<title>`, description, canonical, Open Graph (type, site name, title, description, URL, image with size and alt) and `twitter:card` `summary_large_image`. Descriptions are the entry's finding followed by "Synthetic data, DataDNA <Month> <Year> challenge."
- The dashboard's canonical URL has no query, so filtered links count as one page.
- The browser still routes pages, and unknown paths still fall back to the home HTML.

### Preview images

- 1200×630 JPEG in `public/og/`: the gallery images are WebP and not wide, which previews crop or may not support.
- `npm run og` draws them with the installed Chrome from `entries.ts` and the card images ([card images](card-images.md)): month, Practice or Entry, company, finding, the card's chart, and the "Synthetic data" note. They are committed, so the site build needs no browser.
- `public/og/manifest.json` holds a hash of what each image was drawn from. A test fails when the finding or the card image has changed since; run `npm run og` again.

## Tests

- `meta.test.ts`: titles, descriptions, URLs, escaping, no duplicate tags, a missing tag is an error, sitemap; every preview image exists, is 1200×630 and is up to date.
- `e2e/smoke.spec.ts`: the raw HTML of every page has its own canonical URL and image, the image is served as JPEG, the sitemap lists every page.

## Done when

- [x] Unit and smoke tests pass; the build writes all pages
- [x] Live HTML checked on datadna.vvizh.com
