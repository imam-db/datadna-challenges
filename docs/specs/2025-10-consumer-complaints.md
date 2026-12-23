# October 2025: consumer complaints about one US bank

Status: done (2026-12-23). Practice entry: the challenge had ended when the work started.

## Goal

The brief asks when and where complaints rise, what they are about, how companies answer, and which companies stand out. The brief puts the analyst at the regulator. Answer with what the complaints warn about and what the regulator could do first, and say plainly which of the questions the file cannot answer.

## What the data allows

Checked before designing anything:

- **The complaints are real**: 62,516 from the CFPB's Consumer Complaint Database, 1 May 2017 to 28 August 2023. Product, issue, state, channel, answer and the "timely" mark are strongly linked to each other.
- **The companies are not.** The 1,081 company names, their market share, size and reputation, and the response time in days have no link with anything. The complaints per company follow a lottery.
- **It is one bank.** The number of rows, the average wait and the share of timely answers equal those of a public file of Bank of America's complaints. The CFPB's site refuses automatic look-ups, so this rests on those matches and on the peak after the order of 11 July 2023. The entry's title says "one large US bank"; the name appears where the evidence is given.
- So three of the brief's questions (speed of answers, complaints for market share, company traits) cannot be answered. The Method tab shows why.
- Complaints are what customers say, not proof. The last weeks are incomplete, because complaints are published after the answer or after 15 days.

## Design

- Analysis: `common.py`, `01_fraud.py`, `02_late.py`, `03_volume.py`, `04_source.py`, `05_dashboard_data.py`. Shares with 95% Wilson intervals, ratios with 95% intervals for counts, and a weekly control limit (three standard deviations, at least five late) for late answers.
- Dashboard: the December 2025 dashboard's shell and shared files, the decision first, [ADR 0010](../adr/0010-one-meaning-per-chart-colour.md) colours. Six tabs:

| Tab | Shows |
| --- | --- |
| Summary | The decision, three actions with a number each, four KPIs, accounts and cards opened in someone's name by quarter, findings in one line each |
| Opened in their name | Bank accounts against cards by month, the states that stand out, how the bank closes these cases |
| Late answers | Late answers by week with the alarm level, the first alarm and the peak marked, by month since 2017, by product in both waves |
| Money back | Complaints closed with money back by subject, and for low funds by year |
| Peaks | Benefit cards in the pandemic, the days after the regulator's order, the difference between 2018 and 2022 by subject |
| Method | The invented columns against chance, how it was measured, what the data cannot show |

- Only totals are published: no complaint numbers and none of the invented company names.

## Tests

- `05_dashboard_data.py` checks that every number quoted in the findings is the computed one.
- Dashboard unit tests: views and tables agree, every tab renders, the footer says the data is real, no complaint numbers in the published data.
- Smoke tests: the same as the other dashboards.

## Done when

Live at `/2025-10-consumer-complaints/dashboard/`, in the gallery as `practice`, checks green, live smoke tests passed.
