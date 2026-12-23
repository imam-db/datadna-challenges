# September 2025: which loans should Nova Bank refuse?

Practice entry for the [DataDNA September 2025 challenge](https://datadna.onyxdata.co.uk/challenges/september-2025-datadna-credit-risk-analytics-challenge/). Nova Bank is invented and the loans are synthetic: everything below holds in this scenario.

## Headline numbers

| | Six profiles | Two cut-offs |
| --- | --- | --- |
| Loans refused | **4,709** (14.5%) | 7,927 (24.3%) |
| Defaults avoided | **66.2%** | 70.6% |
| Good borrowers refused | **0** | 2,909 |
| Default rate of the loans that are left | 8.6% (95% CI 8.3 to 8.9) | 8.5% (95% CI 8.1 to 8.8) |

Today 7,108 of 32,581 loans default: 21.8% (95% CI 21.4 to 22.3). "Two cut-offs" refuses every loan of grade D to G and every loan over 30% of a year's income. A good borrower is one who repaid.

## In short

One line per finding, for the dashboard's summary; the full findings follow.

1. **Six loan profiles always failed.** All 4,709 loans in them defaulted, two thirds of all defaults.
2. **Broad cut-offs refuse good borrowers.** Refusing grades D to G and loans over 30% of income avoids 70.6% of defaults, but turns away 2,909 people who repaid.
3. **For renters, 30% of income is a cliff.** 30.7% default just under it and 100% above it.
4. **Weak grades are priced far too low.** Grade D pays 15.4% interest and would need 86.5% to cover its losses.
5. **A past default adds nothing to the grade.** In grade D, 60.1% default with one and 57.9% without.

## Top findings

1. **In six loan profiles every loan defaulted.** Renters who borrow over 30% of a year's income (2,345 loans); incomes under $20,000 with a loan over 15% of it (765); renters with a grade of D or worse and under three years in the job (1,236); debt refinancing with such a grade, unless the home is owned outright (741); medical loans with such a grade and a mortgage (283); and home improvement by renters who earn under $35,000 (308). Together they are 4,709 loans, because some fit more than one profile. They hold $55.0 million of the $77.1 million that was lent and not repaid as agreed.
2. **Two broad cut-offs avoid slightly more defaults and refuse 2,909 good borrowers.** Refusing every loan of grade D to G or over 30% of income avoids 70.6% of the defaults, against 66.2% for the six profiles. The price is 11.4% of all borrowers who repaid. It falls on the safest: the cut-offs refuse 25.1% of the good borrowers who own their home outright, although only 7.5% of outright owners default.
3. **Default jumps at two lines, it does not climb slowly.** Among renters it goes from 30.7% for loans of 26 to 30% of income to 100% above that; for everyone else it goes from 19.0% to 20.5%. Between grades C and D it goes from 20.7% to 59.0%. On the safe side, none of the 2,062 outright owners with a grade of A to C and an income of $20,000 or more defaulted.
4. **Interest does not pay for the weak grades.** If 60% of a defaulted loan is lost, grade D would need 86.5% interest for a year to break even, and it pays 15.4%. Without the six profiles it would need 17.0%. Grades A to C then earn more than they need, and E and F still fall short (17.0% against 25.0%, 18.5% against 34.6%).
5. **A past default matters only through the grade.** Borrowers with a past default fail twice as often (37.8% against 18.4%). But the grade already counts it: no one with a past default has an A or B. Within grades C to F the difference is gone.

## Recommendations in short

One line per recommendation, for the dashboard's summary; the full recommendations follow.

1. **Refuse six loan profiles, not every weak grade.** They hold two thirds of the defaults and not one borrower who repaid. The usual cut-offs would turn away thousands who did.
2. **Offer a smaller loan before a refusal.** Six in ten of the refused loans are simply too large for the income. Renters who borrowed 30% of income or less mostly repaid.
3. **Raise the price of grades E and F, stop grade G.** Once the six profiles are gone, grade D almost pays for itself. E and F do not, and 63 of 64 G loans failed.
4. **Do not count a past default twice.** The grade already holds it. A second penalty refuses people without avoiding defaults.
5. **Try the rules on newer loans first.** Rules that never miss do not exist in real lending.

## Recommendations

1. **Refuse six loan profiles, not every weak grade.** The rule tester on the Lending rules tab shows what each profile adds. The first three do most of the work: 3,848 of the 4,709 loans. Keep the grade as one ingredient of the profiles, not as a rule of its own.
2. **Offer a smaller loan before a refusal.** A renter who asks for 40% of income can be offered 30%, and the same goes for low incomes at 15%. Loans just under the line did default less, but these were other borrowers. Whether a smaller loan would have saved the same person is not in the file, so try it with a limited number and compare.
3. **Raise the price of grades E and F, stop grade G.** After the six profiles E would need about 25% and F about 35%. If that is above what the law or the bank's own standards allow, refuse them instead. Grades A to C leave room for a lower price.
4. **Do not count a past default twice.** Leave it in the grade, and take it out of any extra checks after the grade. A grade of C with a past default performs like a grade of C without one.
5. **Try the rules on newer loans first.** Apply them on paper to loans that were not used here, and count the good borrowers they would refuse. Also record what this file lacks: the date of the loan, late payments by month, money recovered, and the applications that were refused.

## Method notes

- **A public file with extra columns.** Twelve columns, the outcome among them, are the [credit risk dataset on Kaggle](https://www.kaggle.com/datasets/laotse/credit-risk-dataset), also with 32,581 loans. The challenge added client numbers, places, personal details and more.
- **Why the data is called synthetic.** Groups of hundreds of loans that all default do not happen in real lending. The outcomes must have been written, at least partly, by fixed rules. The profiles found here are probably those rules.
- **The added columns are random.** Default is 21.7% to 21.9% in all three countries and the same for women and men. The chart shows how little each added column says next to the original ones. They are not used in any finding.
- **A model as a check.** The six profiles were found by looking at the same loans they are tested on. So a model (gradient boosting) scored each loan without having seen it. Refusing its riskiest 14.5%, the same number of loans as the profiles, avoids 66.4% of defaults and refuses 4 good borrowers.
- **Break-even interest.** The interest for one year at which repaid loans cover failed ones, with 60% of a failed loan lost. That share is an assumption. At 40% grade D would still need 57.7% before the profiles, and 11.3% after them.
- **Odd values kept.** 3,116 loans have no interest rate and 895 no time in the job (unknown counts as short in the profile). Six borrowers are over 90, up to 144, and two have 123 years in the job. 165 loans repeat another one in all original columns.

## What the data cannot show

- **Differences between countries.** The brief asks about the US, the UK and Canada. The country column is random, so the file has no answer.
- **Whether lending treats women and men alike.** Gender is random here as well. Equal rates in this file say nothing about a real bank, and the rules need a test on real records.
- **Early signs of trouble.** There are no dates and no payments over time, and the column with past late payments is random.
- **Who was refused.** The file only has loans that were granted. A rule can look better or worse on people the bank has never lent to.
- **What was lost.** There is no money recovered after a default and no cost of a refusal, so amounts here are loans, not losses.
- **Cause.** The profiles say which loans failed, not why, and not whether a changed loan would have been repaid.
