# Findings: maritime terminals, 2021 to 2024

Synthetic data, DataDNA April 2026 challenge. The company and every figure are fictional.

A movement is one row of the data; its duration is in hours. "Shuffled" means that the 15,000 durations were dealt out to the movements at random, so that any pattern left is chance.

## Headline numbers

| Measure | Value | Cut |
| --- | --- | --- |
| Average movement | **501.2 hours** (95% CI 496.6 to 505.9) | 15,000 movements, 50 terminals; the 15% target is 75.2 hours less |
| Slowest against fastest terminal | **66.9 hours** apart | Shuffled data gives 74.6 hours, and a gap at least this wide in 78% of 5,000 shuffles |
| Ten fastest terminals of 2021–22, in 2023–24 | **+12.0 hours** (95% CI −3.8 to 27.9) | Against the other 40; they had been 48.8 hours faster |
| Error when predicting a duration from every factor | **251.2 hours** | Always guessing the average misses by 250.6 hours |
| Movements in the week of the Suez blockage | **56** | 57.5 expected from the 2021 average, 43 to 72 by chance |
| Movements a year, 2021 to 2024 | **+40%** (95% CI 34 to 47) | 3,000 to 4,200 |

## In short

One line per top finding, for the dashboard's summary; the full findings follow.

1. **No terminal is a proven bottleneck.** The slowest and fastest are 66.9 hours apart. Random shuffles of the same movements put them 74.6 hours apart.
2. **The fastest terminals did not stay fast.** The ten best of 2021–22 were 48.8 hours faster than the rest, then 12.0 hours slower in 2023–24. Only one stayed in the top ten.
3. **Nothing recorded explains a slow movement.** Ship type, ship age, shift, hub and cargo size together predict a duration no better than the average does.
4. **The Suez blockage left no trace.** 56 movements that week, 57.5 expected. No hub stands out in the five weeks from the blockage.
5. **Only volume changed.** Movements rose 40% in three years, from 3,000 to 4,200, while the average duration stayed near 501 hours.

## Top findings

1. **No terminal is a proven bottleneck.** Peter Griffin is the slowest terminal at 538.0 hours and Scott Ray the fastest at 471.0, a gap of 66.9 hours. With 50 terminals of about 300 movements each, luck alone spreads them that far: shuffled data gives a gap of 74.6 hours in the middle case and at least 66.9 in 78% of shuffles. Two terminals fall outside their 95% range of chance (Peter Griffin and John Park); 2.5 of 50 are expected to. This is not for want of data: a terminal 47.2 hours (9%) slower than the rest would have been seen four times out of five.
2. **The fastest terminals did not stay fast.** Averages of 2021–22 say nothing about 2023–24 (r = −0.20, 95% CI −0.45 to 0.08). The ten fastest terminals of the first two years were 48.8 hours faster than the other 40; in the next two they were 12.0 hours slower (95% CI −3.8 to 27.9), and one of the ten was still in the top ten. Moving work to the fastest terminals would have saved nothing.
3. **Nothing recorded explains a slow movement.** Of nine factors tested, none separates durations more than chance at the usual 5% limit. The lowest is shift (p = 0.051), and one of nine tests comes out that low 38% of the time. Night movements are 8.9 hours shorter than day ones (95% CI −18.2 to 0.3), so they do not take longer. Passenger ships take 14.1 hours longer than the rest (3.7 to 24.6), the only one of 21 groups whose interval leaves out zero, where one is expected; even if real it is 3% of the average, against a 15% target. All factors together miss a new movement's duration by 251.2 hours on average, and the plain average misses by 250.6.
4. **The Suez blockage left no trace.** From 23 to 29 March 2021 the terminals handled 56 movements against 57.5 expected, and in the four weeks after 249 against 230.1, inside the range of chance (200 to 260). No regional hub's duration moved clearly in those five weeks. One week is a small sample: movements would have had to change by 37% to be sure to notice, and durations by 49 hours over the five weeks. A blockage that stopped trade would have shown; a mild slowdown might not.
5. **Only volume changed.** Movements rose from 3,000 in 2021 to 3,750, 4,050 and 4,200 in 2024, 40% in all (95% CI 34 to 47). Containers per movement stayed near 501 and the average duration went from 496.9 to 504.8 hours, within chance. Within each year the months are level: the number of movements falls outside its range of chance in one of 48.

## Recommendations in short

One line per recommendation, for the dashboard's summary; the full recommendations follow.

1. **Do not expand or shift work between terminals on this ranking.** A list of the slowest terminals looks like a plan, but these differences are what luck alone produces. Money spent on them has no better chance than a draw.
2. **Fix the duration field first.** Every length from minutes to six weeks is equally common, which no crane or berth produces. Find out what the field measures.
3. **Do not chase the fastest terminals.** Moving work to the ten best of 2021–22 would have made 2023–24 no quicker.
4. **Plan for the growth instead.** More movements is the one change that is certain. Ask each terminal how much room it has left.
5. **Record what a bottleneck leaves behind.** Arrival, start and end of each movement, the queue, and each terminal's capacity.

## Recommendations

1. **Do not expand or shift work between terminals on this ranking.** The brief asks for the terminals to expand and an allocation that cuts movement times by 15%. In this data neither exists: the ranking changes completely between the first and last two years, and no terminal, ship type or shift is reliably anywhere near 75.2 hours quicker.
2. **Fix the duration field before the Q1 2025 review.** Durations run evenly from 2 minutes to 1,000 hours: 362 movements took under a day and 4,268 more than 30 days, at every terminal alike. Real handling times cluster around a typical value. Check with two or three terminals what the clock starts and stops on.
3. **Test an allocation on later data before moving work.** Any ranking has a top ten. Choose on one period and measure on the next, as done here with 2021–22 and 2023–24, before contracts or crews move.
4. **Plan capacity for the growth.** 40% more movements in three years is far outside chance. The dataset has no capacity, so it cannot say which terminal fills up first; each terminal can.
5. **Record what a bottleneck leaves behind.** Time of arrival, start and end; the number of ships waiting; berths, cranes and yard space in use and in total; the shift of the movement instead of the day; and an own number per movement. With those, about 300 movements a terminal are enough to spot one that is 9% slower.

## Method notes

- **Shuffle test.** The durations are dealt out to the movements at random, 2,000 to 5,000 times. The share of shuffles that separates the groups at least as much as the real data is the p-value. If it is not small, chance explains the pattern.
- **Range of chance.** For a terminal or month: the overall average ± 1.96 × 289.1 ÷ √(its movements). About one in 20 falls outside by luck.
- **Intervals.** 95% intervals, from the normal approximation. On synthetic data they describe the scenario's noise, not real-world uncertainty.
- **What would have been seen.** Every "no difference" comes with the difference that this many movements would show four times out of five: 47.2 hours for one terminal against the rest.
- **All factors together.** A linear model on terminal, ship category and age, shift, containers, weekday and month, fitted on nine tenths of the movements and judged on the tenth it has not seen, ten times over.
- **Suez.** The Ever Given blocked the canal from 23 to 29 March 2021; the date comes from outside the data. Expected movements are the 2021 average per day. Weekly movements in 2021 move a little more than chance for some choices of the week's first day (p from 0.01 to 0.11), but the weeks that stand out are in January, June, July, September and November.
- **Ship names.** `vessel_key` links a movement to its ship. The separate `vessel_id` column disagrees with it in 909 rows, but the category never does.

## What the data cannot show

- **Capacity and use.** The brief wants utilisation compared with capacity, but there is no capacity column and nothing to work it out from. Movements per terminal run from 262 to 329, no more unequal than chance (p = 0.78), and busier terminals are not clearly slower (r = 0.18, 95% CI −0.10 to 0.44).
- **Where the terminals are.** 13 of the 50 lie beyond 60 degrees north or south, coordinates do not match the regional hubs, and all 15,000 routes are the same line. There is no map for that reason.
- **Who the terminals are.** Their names are people's names. They are the dataset's labels, not real people.
- **What a passenger ship carries.** Passenger ships move as many containers (501) as container ships (500).
- **How old the ships are.** 406 of 1,000 were built before 1950, the oldest in 1900, and 93 movements took place before their ship was built. Those count as under 20 years.
- **Night work inside a day.** Shift belongs to the date, so a whole day is either Day or Night.
- **Single movements.** 15,000 rows share 1,001 movement numbers, so a movement cannot be followed or a double entry found.
