# 0010. A colour in a chart has one meaning

- Status: Accepted
- Date: 2026-12-23

## Context

ADR 0008 gave the colour of a KPI one meaning. The charts had no such rule. In the October dashboard amber meant London on one tab, the weekend on another and food on a third, and green was the default for anything without a colour. In the chart of 60 stores 53 were bright green, so the three that need a review did not stand out.

## Decision

- **Blue** is what the chart's title is about: London, the weekend, this store.
- **Grey** is what it is compared with.
- **Red and green** are judgements, as in ADR 0008: only where the finding says bad or good.
- **Amber** is a warning on a number (KPI tiles, calculator results) and is not used in charts.
- Categories with no order or judgement (the four kinds of product) are the one exception: blue, purple, white and grey, named at the line ends.
- A store has the same colour in charts that answer the same question.
- A unit test holds each chart to this. October follows the rule now; May, November and December when they are next changed.

## Options considered

- One fixed colour for London everywhere: a colour spent on one region, on tabs that are not about it.
- A different colour for each topic (purple for loyalty): it looks varied, but tells the reader nothing the tab does not.

## Consequences

- Charts are quieter; the coloured mark is the one the title names.
- Every new chart needs a decision on its subject. Until then it is grey.
- Until the older dashboards follow, colours differ between them and October.
