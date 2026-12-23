# December 2025: Long Beach animal shelter

Status: done (2026-12-23). Practice entry: the challenge had ended when the work started.

## Goal

The brief asks how arrivals and outcomes change over time, which animals leave alive, which stay longest, and which actions would save the most animals. Answer with the few things the shelter can act on.

## What the data allows

Checked before designing anything:

- **Real data**, the first in this gallery: 52,343 stays of 50,455 animals at the City of Long Beach's shelter, January 2017 to 26 November 2025 ([ADR 0011](../adr/0011-real-data-is-labelled.md)). Its adoptions match the figures the city published: 686 against 687 in 2018, 1,944 against 1,968 in 2022.
- The patterns are strong: age, condition, season and year all separate outcomes far beyond chance.
- The mix of animals changed a lot. Yearly rates alone would blame or praise the shelter for who arrived, so rates are also shown like for like.
- Staff label the condition on arrival. If they now call an animal ill sooner, part of the change is in the label. The findings say so.
- The file counts bodies collected, lost records and double entries as alive. They are left out.

The September 2026 challenge (Golden Wok) was tried first and dropped: its columns are random numbers (food at 507 °C on average, riders at 522 km/h) and none of the brief's patterns is in them.

## Design

- Analysis: `common.py`, `01_cats.py`, `02_dogs.py`, `03_space.py`, `04_dashboard_data.py`. Shares with 95% Wilson intervals; like-for-like rates weight each group by its share over all years, with intervals from resampled animals.
- Dashboard: the April 2026 dashboard's shell and shared files, the decision first, [ADR 0010](../adr/0010-one-meaning-per-chart-colour.md) colours. Five tabs:

| Tab | Shows |
| --- | --- |
| Summary | The decision, three actions with a number each, four KPIs, live release of young kittens and adult cats by year, findings in one line each |
| Kittens | Euthanasia for being too young, live release by month of arrival, by age in weeks and by year |
| Cats and dogs | Adult cats and lost dogs as recorded and like for like, condition on arrival, how lost dogs leave, dogs put down for behaviour |
| Space | Long stays and the days they take, arrivals by month, animals in care |
| Method | The check against the city's figures, how it was measured, what the data cannot show |

- Only totals are published: no addresses, coordinates, names or animal numbers.

## Tests

- `04_dashboard_data.py` checks that every number quoted in the findings is the computed one, and refuses identifying fields.
- Dashboard unit tests: views and tables agree, every tab renders, the footer says the data is real.
- Gallery tests: a real entry must name its source and say "real" in its alt texts.
- Smoke tests: the same as the other dashboards.

## Done when

Live at `/2025-12-animal-shelter/dashboard/`, in the gallery as `practice`, checks green, live smoke tests passed.
