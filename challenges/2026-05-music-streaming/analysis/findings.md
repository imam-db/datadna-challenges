# Music streaming analytics: findings

**Period:** 2021-01-11 to 2024-12-31 (48 months)
**Scope:** 961 users, 448 artists, 774 tracks, 10 markets
**Data:** 224,078 listening sessions, 3,640 subscription events

All data is synthetic, from the DataDNA May 2026 challenge. The first sentence under each section heading below is used as that tab's headline in the dashboard.

---

## Executive summary

### Headline numbers

| Metric | Value |
|---|---|
| Current MRR | **$8,139 a month** |
| Session revenue, 2021–2024 | **$852** |
| Listening hours, 2021–2024 | **5,747** |
| Session revenue per user, 2021–2024 | **$0.89** |
| Skip rate | **12.9%** |
| 2021 signups who cancelled a paid plan and never came back | **5.2%** |
| **Fraud-flagged users** | **482 (50.2%)** |
| **MRR from fraud-flagged users** | **$4,032 a month (49.5%)** |

### In short

1. **Half the users are flagged as fraud.** 482 of 961 users (50.2%); they bring 67.7% of session revenue and 49.5% of current MRR.
2. **Premium earns the most; Family is worth the most per customer.** Premium has 42% of session revenue; a Family customer is worth $258 over a lifetime, against $201.
3. **Paying users' sessions get shorter before they cancel.** 85 s in the last 90 days against 99 s before; skips hardly change.

### Recommendations in short

1. **Report every number with and without fraud-flagged users.** Revenue, retention and royalties all change when the flagged half is taken out.
2. **Act on falling listening before a cancellation.** Flag paying users whose 30-day average session falls 15% or more below their own usual length, and test a retention offer.
3. **Aim upgrade offers at Free users who listened a lot in the last 30 days.** 15.1% upgrade after 16 or more sessions, against 5.7% after none; start in the UK and Japan.

### Top 3 findings

1. **Half the users are flagged as fraud.** 482 of 961 users (50.2%) carry the flag. They account for 67.7% of session revenue and 49.5% of current MRR, and for 97.5% of sessions that start between 3:00 and 5:59 AM.
2. **Premium earns the most; Family is worth the most per customer.** Premium has 43% of sessions and 42% of session revenue, and its cancellations cost $1,548 of the $2,433 lost to churn (64%). Family costs more per account ($14.99 against $9.99) and has the highest lifetime value ($258 against $201), but brings fewer sessions than Premium.
3. **Paying users' sessions get shorter before they cancel.** In the 90 days before a paid cancellation their sessions on a paid tier average 85 s, against 99 s in the 90 days before that and 99 s for paying users who never cancelled (14% shorter; 95% CI 8% to 19%, resampling users). Without fraud-flagged users: 125 s against 143 s and 145 s (13% shorter, 95% CI 10% to 15%). Skips hardly change (10.2% against 10.1%).

### Top 3 recommendations

1. **Report every number with and without fraud-flagged users.** Revenue, retention and royalties all change when the flagged half is taken out: 98.8% of the plays of the most-played track come from flagged accounts, and so does half of MRR. Review the flagged accounts before acting on growth numbers; removing them is a business decision, not a cleanup. The dashboard's "Fraud-flagged users" switch shows both.
2. **Act on falling listening before a cancellation.** Flag paying users whose average session over 30 days falls 15% or more below their own usual length, and test a retention offer on them; skip rate is not a useful signal. In 2024 about 5 paying users a month cancelled, $60 of MRR a month ($14 from users without a fraud flag), but 50 of the 63 upgraded again later, after a median of 62 days. The lasting loss was about $13 of MRR a month (95% CI $6 to $20; $5 without flagged users, 95% CI $1 to $10), and each paid cancellation missed about $35 of subscription revenue (95% CI $27 to $43) before the user came back or the data ended. Keep an offer's cost per saved user below that, and compare against a hold-out group, since most cancellers return without one.
3. **Aim upgrade offers at Free users who listened a lot in the last 30 days, starting in the UK and Japan.** After 30 days with 16 or more sessions on Free, 15.1% of users upgrade in the next 30 days, against 5.7% after 30 days with none (95% CIs 12.8–17.7% and 4.2–7.6%, resampling users; 18.3% against 5.4% without flagged users). How they listen (skips, session length, discovery) makes little difference. The UK (60%) and Japan (63%) have the lowest paid share of the ten markets, and stay lowest without flagged users (59% and 53%).

---

## Revenue and business health

### MRR over time

- **MRR rose every month, from $45 to about $8,140, with upgrades adding $13,809 and downgrades taking back $5,665.**
- **The December 2024 upgrade peak is a bookkeeping batch, not customers upgrading.** On 31 December 2024 at 00:00, the last day of the data, 110 tier changes were recorded at once: 76 upgrades and 34 downgrades, all but one with the trigger "reconciliation". Each one sets the user to the tier in the user table (100% match). Without the batch, December 2024 had 38 upgrades, against 26.5 a month in the rest of 2024, and only 13 user-driven ones (14.9 a month). The batch adds $844 of upgrade MRR and takes $345 back in downgrades: **$500 of the $8,139 current MRR comes from this one day**. For 56 of the 75 users it moved up, their last session before it was still on the Free tier, so the event log, the user table and the listening data disagree about these users' tiers.
- Earlier Decembers are no real peak, and show neither a campaign nor renewals. December 2022 had 21 upgrades (19.7 a month otherwise) and was not even the year's top month for upgrade MRR (July was). December 2023 had 34 (25.3 a month), but the extra came from reconciliation (16, against 9 a month), not from users (18 user-driven, against 16.3). Ad- and promotion-triggered upgrades were a little higher in those Decembers (11 against 6–7 a month), but too few to show a campaign. Renewals (retention events) are no higher in December (52, against 54 a month). Without flagged users the picture is the same: their batch has 26 upgrades and 12 downgrades, also at 00:00 on the last day.
- "Reconciliation" is the most common trigger for tier changes, for upgrades (440) and downgrades (215) alike, and it grows over 2024 (10 events in January, 32 in October, 145 in December). Treat reconciliation changes as corrections of the record, not as sales or as lost customers; the dashboard's "Upgrades by month, by trigger" card separates them.
- The running total of monthly changes ends at $8,143.50, $5 above the $8,138.50 that current subscriptions add up to: a small gap in the source data.

### Session revenue by tier, 2021–2024

| Tier | Sessions | Revenue | Share | Revenue / listener | Skip rate |
|---|---|---|---|---|---|
| Premium | 96,613 | $360.71 | **42.3%** | $0.55 | 10.6% |
| Free (ads) | 65,443 | $257.46 | 30.2% | $0.30 | 20.0% |
| Family | 62,022 | $233.96 | 27.5% | $0.51 | 9.2% |

Free earns slightly more per session than the paid tiers ($0.0039 against $0.0037), from ads. Premium and Family earn about the same per listener, although Family costs more per account ($14.99 against $9.99): each Family account includes several listeners, so it is cheaper per head. Users who changed tier are counted in each tier they listened in.

### Revenue by market

- Canada has the most MRR ($1,169, 14.4%), then France ($954, 11.7%) and Australia ($869, 10.7%).
- France has the highest paid share (77.6%), ahead of the US (71.7%) and Canada (71.4%).
- The UK has the lowest paid share (60%) and 7.9% of MRR.

### Churn

- 635 churn events over four years cost $2,433 of MRR in total, but only the 214 from Premium or Family cost MRR (`09_cancellation_cost.py`). In 2024 there were about 15 churn events a month and 5.25 paid cancellations, costing $60 of MRR a month.
- Most paid cancellations are a pause: 50 of the 63 in 2024 upgraded again later, after a median of 62 days (82.5% of all paid cancellations with at least 180 days of data after them came back). The ones that did not come back by the end of the data are $12.91 of MRR a month; cancellations late in 2024 had less time to return, so that figure leans high.
- Counting the months until the user came back or the data ended, a 2024 paid cancellation missed $35 of subscription revenue on average ($2,208 in all).
- Premium cancellations cost the most: 155 of them, $1,548 (64% of the total).
- A Family cancellation costs the most each: $15 on average.
- Free cancellations cost no MRR but make up 66% of all cancellations; each is a lost chance to upgrade.

---

## Customer behaviour

### Listening by tier

- **Paid listeners use the service about twice as much as Free ones and skip half as often: 149 sessions per Premium listener against 77 per Free listener.**
- Premium: 149 sessions and 4.0 hours per listener.
- Family: 135 sessions and 3.7 hours per listener, and the lowest skip rate (9.2%).
- Free: 77 sessions and 1.7 hours per listener, and the highest skip rate (20%).

### When people listen

- Friday, Saturday and Sunday each have about 17.5% of sessions; weekdays about 11.8% each.
- Daytime listening peaks from 7 to 9 AM and from 6 to 10 PM.
- Sessions from 3:00 to 5:59 AM make up 31% of all sessions, and almost all of them come from fraud-flagged accounts (see the fraud section).
- December is the highest session-revenue month every year (Dec 2024: $55.40).

### Free listeners who upgrade

An earlier version said heavy Free listeners upgrade 74.7% of the time against 49.6% for light ones. That compared users whose current tier is Free, so all 174 "upgraders" had since dropped back to Free, and it counted their sessions on paid tiers too: upgraders spent 30% of their sessions on a paid tier, non-upgraders 14%. `10_free_upgrades.py` asks again on the 726 users who signed up on Free, using only their listening while still on Free:

| Sessions on Free in the previous 30 days | 30-day stretches | Upgraded in the next 30 days | User-driven | Reconciliation |
|---|---|---|---|---|
| None | 1,062 | 5.7% | 5.3% | 0.5% |
| 1–2 | 1,352 | 8.9% | 6.0% | 3.0% |
| 3–5 | 1,033 | 12.6% | 8.3% | 4.3% |
| 6–15 | 1,042 | 14.1% | 9.0% | 5.1% |
| **16 or more** | **721** | **15.1%** | **10.0%** | **5.1%** |

- **What separates them is how much they listened recently.** The chance of upgrading in the next 30 days nearly triples from no sessions to 16 or more, for user-driven upgrades (organic, ads, promotions) and for reconciliation ones alike. Without flagged users: 5.4% to 18.3%.
- **How they listen does not.** Among stretches with some listening, the thirds by skip rate, session length and new-artist discovery upgrade at 9–14%, with no steady direction; more listening days and more genres go with more upgrades, but both rise with the number of sessions.
- **Who they are hardly does.** Within a year of signup 69% (South Africa) to 84% (Sweden) upgrade; the UK (80%) is not low, Japan (71%) is.
- **Almost every Free signup upgrades in the end:** 632 of 726 (87%), after a median of 138 days, 30% of them first through reconciliation. Early listening changes little over a year: 74% of the quarter with the fewest sessions in their first 30 days upgraded within a year, against 81% of the quarter with the most. Recent listening says when a user is ready, not whether they will ever upgrade.

### Early listening and churn

Users grouped by sessions in their first 90 days, against what happened later (`08_early_listeners.py`):

| Group | Average sessions, first 90 days | Any churn event | Paid cancellation | Upgraded again after it | Paying now | Stopped listening |
|---|---|---|---|---|---|---|
| Low (Q1) | 2.8 | 38.6% | 17.8% | 25 of 42 | 44.9% | 5 |
| Medium-low (Q2) | 10.4 | 37.1% | 14.5% | 26 of 32 | 68.3% | 1 |
| Medium-high (Q3) | 25.7 | 52.2% | 24.8% | 49 of 56 | 78.8% | 0 |
| **High (Q4)** | **108.8** | **62.6%** | **30.8%** | **66 of 70** | **90.3%** | **0** |

**The heaviest early listeners have the most churn events, but they do not leave.** 90% of them pay now, against 45% of the lightest group; 66 of the 70 who cancelled a paid plan upgraded again later; and none of them has stopped listening (no session in the last 90 days of data), against 5 in the lightest group.

The gap comes from what a churn event is in this data, not from users leaving:

- 421 of the 635 churn events are Free-to-Free, with no MRR change, and 444 of the 453 users with a churn event kept listening after their last one. The event that most often follows a churn event is an upgrade (355 times).
- Heavy early listeners almost all become paying users (98.7% have been on a paid tier at some point, against 80.9% in the lightest group), so they have more paid plans to cancel and more tier changes in general. Their paid cancellations are a pause between paid periods, not an exit.
- It is not time since signup: the heavy group signed up later on average, and within a fixed 365 days after signup the rates still rise from 34.5% to 65.8%. It is not the signup year either: the pattern holds within each year (2024 signups: 9.5% to 41.3%). The tier at signup is the same in every group (about 75% Free).
- Fraud-flagged accounts do not cause it. Without them (their own quartiles) any churn event rises from 32.4% to 60.9%, paid cancellations from 14.0% to 30.0%, all 33 heavy listeners who cancelled a paid plan upgraded again, 94.5% pay now, and none stopped listening.

Early heavy listening is a good sign, not a warning. Count paid cancellations, and whether the user comes back, rather than churn events.

### Listening before a cancellation

Paid cancellations only (churn from Premium or Family), and only sessions on a paid tier. Paying users who never cancelled a paid plan are measured over the last 90 days of data:

| Metric | 90 days before a paid cancellation | 90–180 days before | Paying users who never cancelled | Difference |
|---|---|---|---|---|
| Average session (seconds) | 85.3 | 99.1 | 98.6 | **-14%** |
| Skip rate | 10.2% | 11.2% | 10.1% | about the same |
| Sessions per user | 44.8 | 39.1 | 45.1 | about the same |

Until 90 days before a paid cancellation, sessions are as long as those of paying users who stay; then they get shorter. Without flagged users: 125.1 s, against 143.3 s before and 144.7 s for users who stayed; skips 18.5% against 17.2%.

An earlier version compared every churn event (most of them Free-to-Free records, with Free sessions) with all users who never had one, and found 20% shorter sessions and 20% more skips. The skip gap came from Free listening, where skips are about twice as common; among paying users it disappears.

---

## Content and catalogue

### Most-played tracks and artists

- **The most-played tracks are mostly played by fraud-flagged accounts: "Always Be My Baby" has 2,893 plays from 51 people, and only 34 of those plays come from users without a flag.** Flagged accounts make up 76.5% of the plays of the top 20 tracks, against 70.2% of all plays, so royalties on the biggest hits go mostly to flagged listening.
- Without flagged users the most-played track is "It Wasn't Me" by Shaggy (1,314 plays from 278 listeners), and Mariah Carey drops from first to 75 plays.
- The most-played artist is Mariah Carey (3,316 plays, $12.67 of session revenue, 7.7% skip rate).
- Artists with similar play counts have very different audiences: Shaggy has 504 listeners for 2,267 plays, Otis Redding 86 listeners for 2,305 plays.
- By artist, flagged accounts bring 81.2% of the session revenue of the 20 highest-earning artists, against 67.7% of all revenue. 255 of 377 artists get more than half their revenue from flagged accounts, and 30 more than 90%. Mariah Carey earns $12.35 of her $12.67 from flagged accounts (97.5%); Shaggy, with a similar total, only 38%. Royalties are paid out of this revenue, so the artists flagged listening favours would lose most if it were taken out.

### Recommended tracks

- Recommended tracks: 287 plays per track, 13.2% skip rate, 8.1% discovery rate.
- Other tracks: 294 plays per track, 12.7% skip rate, 7.5% discovery rate.
- The two are within a few percent of each other on every measure. Recommendations bring slightly more discovery and slightly more skips, and no measurable difference in how much people listen.

### Playlists

- Public playlists get 3.1 times the plays of private ones (444 against 142) and 5.4 times the listeners (226 against 42).
- Public playlists are also skipped a little less (13.0% against 14.4%).
- A playlist has 7.1 genres on average.

### Genres that markets and age groups prefer

A ratio above 1 means the group listens to the genre more than average.

| Market | Genres above average |
|---|---|
| **South Africa** | Reggae (2.28), Latin (1.35), Metal (1.24) |
| **United States** | Hip-Hop (2.03), Country (1.41) |
| **Brazil** | Latin (2.03), Country (1.82) |
| **Sweden** | Electronic (1.77), Pop (1.32) |
| **Germany** | Hip-Hop (1.71), Metal (1.46) |
| **Japan** | Pop (1.34), Metal (1.26) |

| Age group | Genres above average |
|---|---|
| <18 | Electronic, Hip-Hop, Pop |
| 18-25 | Electronic (2.13), Hip-Hop (1.89), Reggae (1.78) |
| 46-55 | Latin (2.15), Reggae (1.29) |
| 55+ | Jazz (1.28), Country (1.27), Folk |

These preferences can guide which genres to promote in each market.

### Release year

Older tracks have more plays because they have had longer to collect them. Newer tracks are skipped less (15.1% for 2021 releases against 12.5% for 2024), so either the catalogue or the matching is getting better.

---

## User segmentation and lifetime value

### Lifetime value by tier

- **Family accounts are worth the most over a lifetime: $258 on average, against $201 for Premium and $56 for Free.**

| Tier | Average tenure | Session revenue | Subscription revenue | **Lifetime value** |
|---|---|---|---|---|
| Family | 24.6 months | $1.03 | $257 | **$258** |
| Premium | 25.2 months | $1.30 | $200 | **$201** |
| Free | 23.1 months | $0.31 | $56 | **$56** |

Family is worth more than Premium mainly because it costs more per month; tenure is about the same.

### Who the users are

- 48.9% of users are 55 or older; the next largest group, 36-45, has 13.2%. This is unusual for a streaming service and is most likely a feature of the synthetic data.
- Gender is split roughly evenly across five categories (18-23% each).
- Each market has 7.6-13.1% of users; none dominates.
- Devices are split evenly across iOS, Android, macOS, Windows and Linux (18-21% each).

### Lifetime value by market

| Market | Average lifetime value | Total |
|---|---|---|
| United States | $208 | $20,589 |
| Brazil | $200 | $17,439 |
| France | $190 | $18,593 |
| … | … | … |
| South Africa | $141 | $13,994 |

### Family accounts

- 11 account holders have 318 members between them, 29 each on average.
- Holders and members listen about the same (170-185 sessions and about 4.7 hours each).

### Cohort retention

- At least 93% of every cohort is still subscribed after 30 days.
- 77-91% after 90 days.
- 45-61% after a year.
- 34-52% after two years.
- Cohorts that joined too recently have not reached the longer windows; the dashboard leaves those cells blank.

---

## Fraud, risk and data quality

### Who is flagged

- **Half of all users (482 of 961) carry a fraud flag, and their listening looks automated: 2.3 times the sessions, about half the session length, and a 9% skip rate against 22%.**
- That share is far higher than a real service would expect; the flag appears to be a deliberate feature of this dataset.
- The share is similar across tiers (49-51%) and age groups (43-53%), and highest in Japan (60%) and Sweden (56%).

### How flagged accounts listen

| Metric | Not flagged | Flagged | Difference |
|---|---|---|---|
| Sessions per user | 140 | **326** | +133% |
| Average session (seconds) | 137 | **74** | -46% |
| Median session (seconds) | 156 | **34** | -78% |
| Skip rate | 22.0% | **9.1%** | -59% |
| Discovery rate | 15.0% | **4.7%** | -68% |

Many short sessions, few skips and little discovery: the pattern expected from automated streaming.

### By hour

| Hour | Sessions, not flagged | Sessions, flagged | **Flagged share** |
|---|---|---|---|
| 0-2 AM | 506-998 | about 9,000 each | **90-95%** |
| **3-5 AM** | 313-992 | **about 22,600 each** | **96-99%** |
| 7-9 PM | 4,575-4,894 | 3,368-3,514 | 41-43% |

68,177 of the 69,931 sessions that start between 3:00 and 5:59 AM come from flagged accounts (97.5%).

### By device

- Smart speakers (77.4% flagged) and smart TVs (75.6%) have the highest flagged share. One possible reason is that they need little input from a person.
- Car devices have the lowest share, 58.1%, still above half.

### Revenue from flagged accounts

- Session revenue: $576.58 of $852.14 (**67.7%**) comes from flagged users.
- MRR: $4,032 of $8,139 (**49.5%**) comes from flagged subscribers, who pay real money.
- Removing flagged users would cut session revenue by two thirds and halve MRR.
- Their listening also adds to royalty costs, so the revenue they bring is worth less than it looks.

### A simple rule

A rule that flags users with more than half their sessions between 3:00 and 5:59 AM catches 31 users, all of them already flagged as fraud: 100% precision, but only 31 of 482 flagged users (6% recall). The fraud flag agrees with the most obvious automated behaviour, but this rule alone would miss most flagged accounts.

### Data quality

- No orphan foreign keys in any fact table.
- Revenue matches the formulas in the brief (largest difference under $0.00005).
- No paid session under 30 seconds earns revenue, as the rules require.
- 35.3% of sessions have a different tier from the user's current one; expected, because a session records the tier at the time.
- 9.4% of sessions are outside the user's home country, plausible over four years.

---

## Users without a fraud flag

The dashboard's "Fraud-flagged users: Exclude" switch shows every tab except Fraud for the 479 users without a flag. The main differences:

| Measure | All users | Without flagged users |
|---|---|---|
| Users | 961 | 479 |
| Current MRR | $8,139 | $4,107 |
| Session revenue, 2021–2024 | $852 | $276 |
| Skip rate | 12.9% | 22.0% |
| New-artist discovery | 7.8% | 15.0% |
| Sessions starting 3:00–5:59 AM | 31% | 2.7% |
| Paid cancellations, 2024 average | 5.25 a month, $60 of MRR; $12.91 did not come back | 1.25 a month, $14 of MRR; $5 did not come back |
| Free users upgrading in the next 30 days, after 16+ Free sessions | 15.1% | 18.3% |
| The same after no Free sessions | 5.7% | 5.4% |

- What holds for both: weekends carry the most sessions, paid listeners skip far less than Free ones (16-18% against 36%), paying users' sessions get shorter before a paid cancellation, heavy early listeners have more churn events but almost all keep paying, and Free users upgrade more often after a month of heavy listening.
- What changes: the overnight spike disappears, skip and discovery rates roughly double, and the top tracks and artists are different.
- Family and Premium are still worth the most over a lifetime ($272 and $211).

## Rough sizes of the opportunities

- **Upgrades are the biggest lever at this size: if Free users who listen little upgraded as often as those who listen a lot, MRR would be about $526 a month higher after a year, against about $39 kept after a year by saving a quarter of the paid cancellations that do not come back and about $116 from five more points of paid share in the UK and Japan.** Removing the fraud-flagged accounts would take away $4,032, half of MRR. The dashboard's Opportunities tab lets you change these assumptions.

### Fewer cancellations
- In 2024 about 5 paying users cancelled a month, $60 of MRR a month, but 50 of the 63 came back on their own.
- Saving a quarter of the ones that did not come back keeps about $3 of MRR for each month of cancellations, about $39 after a year; counting only users without a fraud flag, about $15 after a year. Saving users who would have come back anyway only saves the months they are away, about $35 each.
- This rests on few users: 13 of the 63 cancellations did not come back, 5 of the 15 without a fraud flag. The 95% CI of the $39 is $19 to $60, and $3 to $30 without flagged users (`11_cancellation_intervals.py`, resampling users 2,000 times). Test the offer for its effect before counting on the money. On synthetic data an interval describes the scenario's sampling noise, not real-world uncertainty.

### More upgrades from Free
- 311 users are on Free now. 227 of them had 0–5 sessions in the last 30 days (light), 84 had 6 or more (heavy).
- Monthly upgrade rates depend on the Free stretch (`10_free_upgrades.py`). Users still on their first one, since signup, upgrade 9.1% a month when light and 14.5% when heavy. Users back on Free after a paid plan upgrade 4.6% and 7.9%. Of the light listeners now, 81 are on a first stretch and 146 on a later one.
- If light listeners upgraded at the heavy rate of their stretch, about 42 more users would be paying after a year (14 + 28), about $526 of MRR a month at $12.52 each, assuming they stay. Without flagged users: 128 light listeners, about 26 more paying users, about $327.
- Most of those users would upgrade later anyway (87% of Free signups do in the end), so the lever brings upgrades forward rather than creating them. The earlier figure ($300, from lifting a 49.6% "light" upgrade share to 60%) rested on users who are Free now and on paid-tier sessions; see "Free listeners who upgrade".

### Fraud
- Separating flagged listening corrects royalty payouts, ad inventory and lifetime value.
- This improves the accuracy of the numbers; it does not add revenue.

### UK and Japan
- In the UK and Japan, each percentage point of paid share is about one more paying user, about $12 of MRR a month.

---

## Next steps

1. Test whether getting light Free listeners to listen more (playlists, reminders, content launches) raises their upgrade rate, or whether listening and upgrading only share a cause; the upgrade lever assumes the first.
2. Find out what "reconciliation" corrects, and which record (event log, user table or listening data) holds a user's real tier; until then, report MRR with and without the last-day batch.
3. Test the retention offer from recommendation 2 against a hold-out group, measuring paid cancellations that do not come back rather than churn events.
4. Get the royalty rate per play, to turn the flagged share of each artist's revenue (on the dashboard's Fraud tab) into money paid out.
