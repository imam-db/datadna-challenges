# March–April 2026: maritime terminals

Status: done (2026-12-23). Practice entry: the challenge had ended when the work started.

## Goal

The brief asks a Senior Operations Analyst to find the bottleneck terminals, measure the 2021 Suez disruption and show how a better allocation of terminals cuts movement times by 15%. Answer those questions, including when the answer is that the data shows no bottleneck.

## What the data allows

Checked before designing anything:

- 15,000 movements at 50 terminals, 2021 to 2024, complete and joined without loss.
- **Durations are flat between 0 and 1,000 hours**, although the dictionary says they follow a normal distribution. Terminal, vessel category, vessel age, shift, regional hub, containers moved, month and vessel do not separate them beyond chance.
- **No Suez effect** in movements or duration. Only the number of movements a year changes: up 40% from 2021 to 2024.
- The brief asks to add terminal capacity. There is no such column and nothing to derive it from, so it is not invented.
- Terminals carry people's names, their coordinates fall on land, on open sea and beyond the polar circles, and every route is the same line. No map.

A ranking of terminals would look convincing and mean nothing. Decided with the owner (2026-12-23): the entry is about telling a bottleneck from chance.

## Design

- Analysis: `common.py`, `01_terminals.py`, `02_causes.py`, `03_suez.py`, `04_quality.py`, `05_dashboard_data.py`. Main tool: shuffle the durations across movements and see how often the shuffled data looks as extreme as the real one.
- Every "no difference" comes with the size of difference that would have been seen, so it is not mistaken for too little data.
- Dashboard: the December dashboard's shell and shared files, the decision first, linked charts and [ADR 0010](../adr/0010-one-meaning-per-chart-colour.md) colours. Five tabs:

| Tab | Shows |
| --- | --- |
| Summary | The decision, three actions with a number each, four KPIs, the gap between terminals against 5,000 shuffles, findings in one line each |
| Terminals | "Find the real ranking": the real ranking among five shuffled ones; each terminal against its range of chance; 2021–22 against 2023–24 |
| Causes | Every group against the rest, next to the 15% target; groups outside the range of chance, found against expected; the flat shape of the durations |
| Suez and volume | Weekly movements in 2021, movements a year, the regional hubs, average duration by month |
| Method | How it was tested, what is wrong with the data, what to record |

- **Find the real ranking.** Six small plots of 50 sorted averages, one real. The reader picks, then the page shows the real one. "New shuffles" draws other shuffles and another place. The averages of 24 shuffles are in the data file, so the page needs no rows.
- Pointing at a terminal marks it in the other chart on the tab, as with stores in December.

## Tests

- `05_dashboard_data.py` checks that every number quoted in the findings is the computed one.
- Dashboard unit tests: the lineup never shows two real rankings, places it differently between rounds and names it only after a choice; views, tables and marks agree; every tab renders.
- Smoke tests: the same as the other dashboards, plus a round of the lineup.

## Done when

Live at `/2026-04-maritime-terminals/dashboard/`, in the gallery as `practice`, checks green, live smoke tests passed.
