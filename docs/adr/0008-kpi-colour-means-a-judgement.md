# 0008. A KPI's colour is a judgement; plain numbers are neutral

- Status: Accepted
- Date: 2026-12-21

## Context

The three dashboards drew every KPI value in the green accent unless it was marked bad or warn. Green reads as "good", so a neutral size (December's headcount, May's MRR) and even a bad number (November's elective wait, nearly doubled) looked like good news. Each dashboard chose its tones on its own, and a new dashboard copied whichever default it started from.

## Decision

- A KPI tile has one of four tones: `neutral` (the default, body text colour), `good` (green accent), `warn` (amber) and `bad` (red).
- A tile is coloured only when the dashboard makes a judgement about the number: the finding says it improved, is on target or beats its comparison (`good`), needs attention (`warn`), or is a problem (`bad`). Sizes, counts, money and correlations stay `neutral`.
- A tone that depends on the data (a country against all regions) is computed, and both directions are judged, never `good` by default.
- New dashboards copy this rule with the `Kpi` component.

## Options considered

- Keep green as the brand accent for every value: it looks lively, but it tells the reader that a doubled waiting list is good.
- Colour by direction (up green, down red): wrong for measures where down is good (turnover, waits, absence).

## Consequences

- Most tiles are now white; colour stands out where it means something.
- Every new KPI needs a decision on its tone; the default is neutral, so forgetting it is safe.
