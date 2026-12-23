# Challenge work

One folder per challenge: `challenges/YYYY-MM-<company>/`, for example `challenges/2026-12-wealdmere/`.

```
challenges/2026-12-wealdmere/
  BRIEF.md        the brief in my own words, with a link to the challenge page
  analysis/       SQL, Python or notebooks; analysis/outputs/ is ignored by git
  report/         export or link notes for the report (no .pbix files)
  data/           the downloaded dataset; ignored by git (ADR 0002)
```

A folder may hold its own project (for example `dashboard/` with its own `package.json` and tests); the site's build and tests ignore it.

| Folder | Status |
| --- | --- |
| [`2026-12-wealdmere`](2026-12-wealdmere/BRIEF.md) | Practice (not submitted). Analysis and dashboard done; in the gallery |
| [`2026-11-health-systems`](2026-11-health-systems/BRIEF.md) | Practice (not submitted). Analysis and dashboard done; in the gallery |
| [`2026-10-sunrise-coffee`](2026-10-sunrise-coffee/BRIEF.md) | Practice (not submitted). Analysis and dashboard done; in the gallery |
| [`2026-05-music-streaming`](2026-05-music-streaming/BRIEF.md) | Practice (not submitted). Analysis and dashboard done; in the gallery |
| [`2026-04-maritime-terminals`](2026-04-maritime-terminals/BRIEF.md) | Practice (not submitted). Analysis and dashboard done; in the gallery |
| [`2025-12-animal-shelter`](2025-12-animal-shelter/BRIEF.md) | Practice (not submitted). Real data. Analysis and dashboard done; in the gallery |
| [`2025-10-consumer-complaints`](2025-10-consumer-complaints/BRIEF.md) | Practice (not submitted). Real complaints, invented company columns. Analysis and dashboard done; in the gallery |
| [`2025-09-credit-risk`](2025-09-credit-risk/BRIEF.md) | Practice (not submitted). Synthetic loans. Analysis and dashboard done; in the gallery |

The gallery itself reads only `src/data/entries.ts` and images in `public/entries/`.
