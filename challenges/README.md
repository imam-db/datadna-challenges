# Challenge work

One folder per challenge: `challenges/YYYY-MM-<company>/`, for example `challenges/2026-12-wealdmere/`.

```
challenges/2026-12-wealdmere/
  BRIEF.md        the brief in my own words, with a link to the challenge page
  analysis/       SQL, Python or notebooks, and their small outputs
  report/         export or link notes for the report (no .pbix files)
  data/           the downloaded dataset; ignored by git (ADR 0002)
```

The gallery itself reads only `src/data/entries.ts` and images in `public/entries/`.
