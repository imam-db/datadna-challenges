# 0009. Numbers behind recommendations carry a 95% interval; no chart has two value axes

- Status: Accepted
- Date: 2026-12-21

## Context

A review of the three dashboards against the dashboard literature (Few, Tufte, Knaflic, *The Big Book of Dashboards*) found two habits that can mislead. First, the recommendations rested on point estimates alone: November's "vacancies explain recovery" looked like a finding until the United Kingdom was left out, and nothing showed how sure any number was. Second, seven charts drew two measures on one plot with a left and a right axis; the reader cannot tell which line belongs to which scale, and the crossing points the eye is drawn to depend only on how each axis was scaled.

## Decision

- Every number a recommendation rests on is published with a 95% confidence interval, computed in the analysis script and asserted to contain its estimate. Correlations across independent units use the Fisher z interval; differences, ratios and correlations whose rows repeat for a unit (a country, a site, a user) use a percentile bootstrap that resamples whole units (2,000 times, fixed seed); single proportions use the Wilson interval.
- Intervals appear in the findings text, in the KPI captions and tables, and as whiskers where a chart compares estimates. Where an interval crosses zero the text says "no clear link", not "no link".
- On synthetic data an interval describes the scenario's sampling noise, and the method notes say so.
- No chart has two value axes on one plot. Two measures with different units on a shared axis are drawn as two stacked panels, each with its own named scale (`lib/panels.ts`). A unit test enforces it in each dashboard.

## Options considered

- Leave uncertainty to the method notes: few readers get there, and the recommendations read as certain.
- Standard errors under independence: too narrow here, because region-years and monthly rows repeat within countries and sites.
- Keep dual axes and colour the axes like their series: still invites false comparisons of the two lines' levels and crossings.
- Index both measures to a base year on one axis: hides the units the reader needs (weeks, %, $).

## Consequences

- The analysis scripts run longer (bootstraps take seconds to a minute each).
- Recommendation texts are a little longer; the short summaries stay under their 260-character limit.
- New charts that would want a second axis need two panels instead; the test fails otherwise.
