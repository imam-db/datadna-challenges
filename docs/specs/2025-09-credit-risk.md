# September 2025: credit risk at Nova Bank

Status: done (2026-12-24). Practice entry: the challenge had ended when the work started.

## Goal

The brief puts the analyst at Nova Bank, a lender in the US, the UK and Canada. It asks who defaults and why, and how lending can become both safer and fairer. Answer with a lending rule the bank can use, show what it costs in good borrowers refused, and say which questions the file cannot answer.

## What the data allows

Checked before designing anything:

- **The file is a public one with extra columns.** 12 of its 29 columns are the [credit risk dataset on Kaggle](https://www.kaggle.com/datasets/laotse/credit-risk-dataset) (32,581 loans). The other columns were added for the challenge.
- **The public part has strong, sharp patterns.** Default depends on the loan's share of income, the grade, the home, the purpose and the time in the job. In six combinations every loan defaulted: 4,709 of 4,709. Real loans never do that, so the outcomes were written by rules. The entry is therefore labelled `synthetic` ([ADR 0011](../adr/0011-real-data-is-labelled.md)) and keeps the "in this scenario" framing.
- **The added columns are random.** Gender, marital status, education, country, city, employment type, open accounts, credit utilisation and past late payments have no link with default. The questions about countries, employment and early signs cannot be answered, and a test for unequal treatment by gender would be empty.
- There are no dates, no recovered amounts and no refused applications.

## Design

- Analysis: `common.py`, `01_lines.py` (where default jumps), `02_rules.py` (six profiles against two cut-offs and a model), `03_price_fairness.py` (interest against losses, who gets refused), `04_columns.py` (which columns mean something), `05_dashboard_data.py`. Shares with 95% Wilson intervals.
- The comparison: refusing every loan of grade D to G or over 30% of income ("two cut-offs"), against refusing six narrow profiles. A gradient-boosted model, scored on loans it was not trained on, checks that the profiles were not picked by luck.
- Dashboard: the October 2025 dashboard's shell and shared files, the decision first, [ADR 0010](../adr/0010-one-meaning-per-chart-colour.md) colours. Six tabs:

| Tab | Shows |
| --- | --- |
| Summary | The decision, three actions with a number each, four KPIs, cut-offs against profiles, findings in one line each |
| Who defaults | The jump at 30% of income for renters, the jump between grades C and D, weak grades by purpose and home, homeowners |
| Lending rules | A rule tester: switch profiles and cut-offs on or off and see defaults avoided and good borrowers refused; the six profiles; the comparison with a model |
| Price | The interest each grade pays against what it would need, before and after the six profiles |
| Fairness | Which good borrowers the cut-offs refuse, and why a past default should not count twice |
| Method | Which columns mean something, how it was measured, what the data cannot show |

- The rule tester reads a table of loans, defaults and amounts by combination of rules (`rules.cells`), so it needs no loan rows. Only totals are published.

## Tests

- `05_dashboard_data.py` checks that every number quoted in the findings is the computed one.
- Dashboard unit tests: views and tables agree, the rule tester gives the analysis's numbers for both presets, every tab renders, the footer says the data is synthetic, no client numbers in the published data.
- Smoke tests: the same as the other dashboards, and one that uses the rule tester.

## Done when

Live at `/2025-09-credit-risk/dashboard/`, in the gallery as `practice`, checks green, live smoke tests passed.
