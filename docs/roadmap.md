# Roadmap

| Item | Status | Notes |
| --- | --- | --- |
| Repo, gallery and entry pages, content rules and CI | Done (2026-12-19) | [Spec](specs/gallery.md) |
| First entries: December 2026 (Wealdmere Group), May 2026 (music streaming) | Started | May 2026 done (2026-12-19): practice entry with its React dashboard (ADR 0003). December: waiting for submission status (deadline 15 Dec 2026), post link and image |
| `datadna.vvizh.com` live | Done (2026-12-19) | Deployed with `wrangler deploy`; the custom domain is in `wrangler.jsonc` |
| Connect Workers Builds (deploy on push to `main`) | Not started | In the Cloudflare dashboard, on the existing `datadna-challenges` Worker; until then deploy by hand |
| Link from vvizh.com Series | In progress | Card with the May 2026 image is live, linking to the GitHub repo; switching the link to datadna.vvizh.com |
| Per-page `<title>`, Open Graph image and sitemap | Not started | Entry pages are routed in the browser; consider prerendering when there are a few entries |
