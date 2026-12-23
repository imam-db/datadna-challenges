# Gallery card images

Status: Done (2026-12-23)

## Problem

The gallery cards showed each dashboard's whole Summary tab, 1600 px wide, in a card about 345 px wide. No text could be read, and the five cards looked alike.

## Design

- Each card shows **one chart** from the dashboard, with a title and the synthetic-data line, at 4:3. The entry page keeps the full image.
- The chart is taken from the built dashboard at the size the card shows it (360×270 at three times the pixels), so its text stays about 10 to 14 px. Nothing is drawn by hand: the numbers are the dashboard's own.
- The chart should back the finding on the card, and neighbouring cards should differ in form.

| Entry | Chart | Form |
| --- | --- | --- |
| December 2026 | Stores fell 15.9 points more than the sites without the reset | Paired bars |
| November 2026 | UK waits kept rising after the EU's fell | Two lines |
| October 2026 | Rent and staffing explain 80% of the differences in profit | Scatter |
| May 2026 | The 3–6 AM sessions come almost entirely from flagged accounts | Bars over a line |
| April 2026 | Which of these six is the real ranking? | Six small panels |
| December 2025 | More young kittens leave alive, fewer adult cats do | Two lines that cross |
| October 2025 | Accounts opened in someone’s name took off in 2022 | Bars by quarter |
| September 2025 | Six profiles avoid defaults without refusing good borrowers | Bars, two by two |

- `Entry.card` holds the image, with its own `alt` (what the chart shows, and that the data is synthetic), `width` and `height`.
- `scripts/card-images.mjs` draws them: `npm run build`, then `npm run cards` (one entry: `npm run cards -- <id>`). The table above lives in its `CARDS`. Run it after changing one of these charts, then `npm run og`, because the link previews show the same chart; nothing notices an outdated image by itself.

## Tests

- `validateEntry`: `card.src` is under `/entries/`, its alt says "synthetic" or "real", as `data` does, its size is positive.
- `entries.test.ts`: both image files exist, and the card image has the size and 4:3 shape that the entry states.
- `App.test.tsx`: the gallery shows the card image, the entry page the full one.
