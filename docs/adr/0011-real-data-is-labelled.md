# 0011. An entry says whether its data is real or synthetic

- Status: Accepted
- Date: 2026-12-23

## Context

Every challenge so far came with a fictional company and synthetic data, and the site said so everywhere: "All data on this site is synthetic". The December 2025 challenge uses real records of the City of Long Beach's animal shelter. Calling them synthetic would be false. They also hold street addresses where animals were found, and animals' names and numbers.

## Decision

- `Entry.data` is `'synthetic'` or `'real'`. A real entry also names its `source`.
- The note on images, previews and dashboards follows it: "Synthetic data, DataDNA … challenge." or "Real data: <source>, DataDNA … challenge." The alt texts must say the same word, and a test checks it.
- From real data only totals are published: no addresses, coordinates, animal names or animal numbers, not even in the analysis outputs that reach the dashboard. The export refuses those fields.
- Findings on real data say what the records can and cannot show about the people who work there. They describe results, not blame.

## Options considered

- Only use synthetic challenges: simple, but the real datasets hold the patterns worth analysing.
- A general line such as "data from DataDNA challenges": true, but it hides which numbers describe the real world.

## Consequences

- The rule in ADR 0002 stays: the dataset itself is never committed.
- Every new entry states its kind of data; there is no default.
