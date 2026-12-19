# Music Streaming Analytics — Findings Report

**Period:** 2021-01-11 → 2024-12-31 (48 months)
**Scope:** 961 users, 448 artists, 774 tracks, 10 markets
**Data:** 224,078 listening sessions, 3,640 subscription events

---

## 🎯 Executive Summary

### Headline Numbers

| Metric | Value |
|---|---|
| Current MRR | **$8,139 / month** |
| Total Session Revenue (4yr) | **$852** |
| Total Listening Hours | **5,747 hours** |
| Session revenue per user, 2021–2024 | **$0.89** |
| Overall Skip Rate | **12.9%** |
| Signup → Churn rate (mature cohorts) | **~50-60%** |
| **Fraud-flagged users** | **482 (50.2%)** |
| **MRR at risk from fraud** | **$4,032 / month (49.5%)** |

### Top 3 Findings

1. **Half the platform is bots.** 50.2% of users are flagged fraud, driving 67.7% of session revenue and 49.5% of current MRR. Fraud signature is unmistakable: 97.5% of sessions starting between 3:00 and 5:59 AM are from fraud-flagged users.
2. **Premium tier is the economic engine.** 43% of sessions, 42% of session revenue, highest revenue per listener ($0.55), and Premium churn accounts for $1,548 lost MRR (64% of the $2,433 lost to churn). Family costs more per account ($14.99 vs $9.99) yet brings fewer sessions and less session revenue than Premium.
3. **Pre-churn behaviour is detectable.** Churning users show **-20% duration** (77s vs 96s) and **+20% skip rate** (15.1% vs 12.6%) in the 90 days before cancellation. This is an actionable leading indicator.

### Top 3 Recommendations

1. **Ship a fraud remediation programme.** Scope the bot base, stop attributing bot revenue to marketing performance, and protect genuine royalty payouts. Expected impact: cleaner KPIs, accurate cohort LTV, reduced royalty leakage.
2. **Launch a pre-churn win-back trigger.** When a paying user's 30-day rolling duration drops below 80s AND skip rate climbs above 15%, fire a retention email / offer. Target: recover a share of the $2,433 already-lost churn revenue and the ~$200/month current churn run-rate.
3. **Invest in markets with headroom.** UK (60% paid share — lowest) and Japan (63% paid) have the lowest paid penetration. Free-to-paid conversion already works (74.7% for heavy free users) — redirect acquisition spend to these markets.

---

## 📈 Revenue & Business Health

### MRR Trajectory

- **MRR grew from $45 to about $8,140** over 48 months, with positive net change every month.
- **Expansion dominant**: $13,809 expansion vs -$5,665 contraction (2.4x expansion-to-contraction ratio).
- **December spikes recurring**: every Dec shows an outsized expansion month (Dec 2022: $205, Dec 2023: $355, **Dec 2024: $1,264**). Likely year-end campaign or auto-renewal reconciliation.
- **Reconciliation is the single largest trigger context** for both upgrades (440) and downgrades (215) — suggests large share of tier movements are system-driven, not user-initiated.

### Revenue Mix (Session-Level, 4-year)

| Tier | Sessions | Revenue | Share | Revenue / listener | Skip Rate |
|---|---|---|---|---|---|
| Premium | 96,613 | $360.71 | **42.3%** | $0.55 | 10.6% |
| Free (ad) | 65,443 | $257.46 | 30.2% | $0.30 | 20.0% |
| Family | 62,022 | $233.96 | 27.5% | $0.51 | 9.2% |

**Insight:** Free tier punches above its weight on revenue per session. Premium and Family are close on revenue per listener although Family costs more per account ($14.99 vs $9.99): each Family account includes several listeners, so it is cheaper per head. Users who changed tier are counted in each tier they listened in.

### Geographic Revenue

- **Canada** leads MRR ($1,169, 14.4% share), then **France** ($954, 11.7%) and **Australia** ($869, 10.7%).
- **France** has the highest paid penetration (77.6%), ahead of US (71.7%) and Canada (71.4%).
- **UK bottom of the pack** — 60% paid, 7.9% MRR share, smallest revenue contribution.

### Churn

- 635 total churn events over 4 years, -$2,433 revenue loss total.
- **Premium** is the most expensive churn segment: 155 events, -$1,548 lost (64% of churn $).
- **Family** churn is biggest per event at avg -$15 per churn.
- **Free churn** is $0 revenue impact but represents lost upsell opportunity (66% of churn count).

---

## 🎧 Customer Behaviour

### Temporal Patterns

- **Peak weekend usage**: Fri/Sat/Sun each ~17.5% of sessions vs weekdays ~11.8%.
- **Two daily peaks**: morning 7–9 AM and evening 6–10 PM — normal "commute + leisure" pattern.
- **Anomalous 3–5 AM spike** (30% of total sessions) — driven almost entirely by fraud (see Fraud section).
- **Q4 seasonality**: Dec consistently the highest revenue month each year (Dec 2024: $55.40 in session revenue).

### Engagement by Tier

- **Premium most active**: 149 sessions/user, 4.0 hours/user.
- **Family close second**: 135 sessions/user, 3.7 hours/user; lowest skip rate (9.2%).
- **Free least engaged**: 77 sessions/user, 1.7 hours/user; **highest skip rate (20%)**.

### Heavy Free → Paid Conversion ✨

- **Heavy free users** (≥97 sessions, top 25%): **74.7% upgrade to paid** (59 of 79).
- **Light free users**: only 49.6% upgrade (115 of 232).
- **Engagement depth is a clear predictor of conversion.** Ring-fencing heavy free users for targeted upsell is high-leverage.

### Engagement → Retention Correlation (Counter-Intuitive!)

Bucketing users by first-90-day sessions vs eventual churn rate:

| Bucket | Avg sessions (first 90d) | Churn rate |
|---|---|---|
| Low (Q1) | 2.8 | 38.6% |
| Med-Low (Q2) | 10.4 | 37.1% |
| Med-High (Q3) | 25.7 | 52.2% |
| **High (Q4)** | **108.8** | **62.6%** |

**Finding:** Higher first-90-day engagement correlates with **higher** churn rate. This looks inverted but is explained by the fraud base: bots churn more and also rack up sessions. When we filter to non-fraud users, signal likely reverses — suggests another cut is warranted.

### Pre-Churn Leading Indicator 🚨

Compared against non-churned users in the same 90-day window:

| Metric | 0-90d pre-churn | Non-churn baseline | Delta |
|---|---|---|---|
| Avg duration (sec) | 77.0 | 96.4 | **-20%** |
| Skip rate | 15.1% | 12.6% | **+20%** |
| Revenue/user | $0.190 | $0.156 | +22% |

**Actionable signal**: watch for 30-day rolling drop in duration + rise in skips per user.

---

## 🎵 Content & Catalogue

### Top Performers

- **#1 artist by plays**: Mariah Carey (3,316 plays, $12.67 revenue, 7.7% skip).
- **#1 track**: "Always Be My Baby" by Mariah Carey (2,893 plays) — dominant single track.
- **Broad appeal vs niche loyal**: Shaggy has 504 listeners for 2,267 plays; Otis Redding has 86 listeners for 2,305 plays. Both top-ranked but very different audience shapes.

### Algorithmic Recommendations

- Algorithmic tracks: 287 plays/track, 13.2% skip, 8.1% discovery.
- Non-algorithmic: 294 plays/track, 12.7% skip, 7.5% discovery.
- **Verdict:** Algo and non-algo tracks perform **within 2-5% of each other** on all metrics. Algorithmic surfacing drives marginally more discovery but at marginally higher skip cost. Algorithm delivers no measurable lift on engagement depth. Investigation opportunity.

### Playlist Influence

- **Public playlists 3.1x the avg plays** of private (444 vs 142), 5.4x the listeners (226 vs 42).
- **Public playlists also show lower skip rate** (13.0% vs 14.4%) — curated public lists retain listeners better.
- Avg 7.1 genres per playlist (high diversity).

### Genre Affinities (Over-Indexing Highlights)

| Country | Over-indexed Genre(s) |
|---|---|
| **South Africa** | Reggae (2.28x), Latin (1.35x), Metal (1.24x) |
| **United States** | Hip-Hop (2.03x), Country (1.41x) |
| **Brazil** | Latin (2.03x), Country (1.82x) |
| **Sweden** | Electronic (1.77x), Pop (1.32x) |
| **Germany** | Hip-Hop (1.71x), Metal (1.46x) |
| **Japan** | Pop (1.34x), Metal (1.26x) |

| Age Group | Top Over-Indexes |
|---|---|
| <18 | Electronic, Hip-Hop, Pop |
| 18-25 | Electronic (2.13x), Hip-Hop (1.89x), Reggae (1.78x) |
| 46-55 | Latin (2.15x), Reggae (1.29x) |
| 55+ | Jazz (1.28x), Country (1.27x), Folk |

**Insight:** These over-indexes support geographic and demographic content investment targeting.

### Track Recency

Older tracks win cumulative plays (4-year effect), but skip rate is declining with newer releases (15.1% for 2021 tracks vs 12.5% for 2024) — either catalogue quality is improving or platform matching is.

---

## 👥 User Segmentation & LTV

### Demographics (961 users)

- **Age skew 55+**: 48.9% of users. Next biggest group is 36-45 at 13.2%.
- **Gender mix roughly even** across 5 categories (18-23% each).
- **Countries balanced** 7.6-13.1% each, no single country dominant.
- **Device OS balanced** (18-21% each across iOS/Android/macOS/Windows/Linux).

### LTV by Tier

| Tier | Avg Tenure | Avg Session Rev | Avg Sub Rev | **Avg Total LTV** |
|---|---|---|---|---|
| Family | 24.6 mo | $1.03 | $257 | **$258** |
| Premium | 25.2 mo | $1.30 | $200 | **$201** |
| Free | 23.1 mo | $0.31 | $56 | **$56** |

**Insight:** Family LTV exceeds Premium — likely because Family subscriptions persist longer and include multiple accounts even though only one pays.

### LTV by Country

| Country | Avg LTV | Total LTV |
|---|---|---|
| United States | $208 | $20,589 |
| Brazil | $200 | $17,439 |
| France | $190 | $18,593 |
| … | … | … |
| South Africa | $141 | $13,994 |

### Family Account Structure

- **11 heads, 318 members** — avg 29 members per head (high concentration).
- Head and member engagement nearly identical (~170-185 sessions/user, ~4.7 hours).

### Cohort Retention (30/90/180/365/730 days)

- **30-day retention consistently ≥93%** across all cohorts.
- **90-day retention 77-91%** — solid early retention.
- **365-day retention 45-61%** — about half retained after 1 year.
- **730-day retention 34-52%** — approximately one-third survive 2+ years.
- Recent cohorts (2024) cannot be measured for long-window retention yet.

---

## 🚨 Fraud, Risk & Data Quality

### Fraud Population

- **482 fraud-flagged users (50.2%)** — extraordinarily high for a real platform; the label appears strong and deliberate in this dataset.
- Fraud rate relatively uniform across tier (49-51%) and age groups (43-53%). Slight elevation in **Japan (60%)** and **Sweden (56%)**.

### Behavioural Signature (Fraud vs Non-Fraud)

| Metric | Non-Fraud | Fraud | Diff |
|---|---|---|---|
| Sessions/user | 140 | **326** | +133% |
| Avg duration (s) | 137 | **74** | -46% |
| Median duration (s) | 156 | **34** | -78% |
| Skip rate | 22.0% | **9.1%** | -59% |
| Discovery rate | 15.0% | **4.7%** | -68% |

**Profile:** bots run many short sessions, barely skip, rarely discover new artists — classic streaming-farm pattern.

### Hourly Signature

| Hour | Non-Fraud Sessions | Fraud Sessions | **Fraud %** |
|---|---|---|---|
| 0-2 AM | 506-998 | ~9,000 each | **90-95%** |
| **3-5 AM** | 313-992 | **~22,600 each** | **96-99%** |
| 7-9 PM | 4,575-4,894 | 3,368-3,514 | 41-43% |

**The 3-5 AM window is a bot smoking gun.** 68,177 of 69,931 sessions in this 3-hour window are fraud — 97.5% concentration.

### Device Risk

- **Smart Speaker 77.4% fraud**, **Smart TV 75.6% fraud** — highest-risk device types; likely used for stream-farming because they have fewer user-input checks.
- Car devices 58.1% — lowest but still elevated.

### Revenue at Risk

- **Session revenue**: $576.58 of $852.14 (**67.7%**) is from fraud users.
- **MRR**: $4,032 of $8,139 (**49.5%**) is from fraud subscribers paying real dollars.
- If the platform removes fraud users entirely: session revenue drops 2/3, MRR halves.
- Even if fraud MRR represents real cash inflow, the listening associated with it inflates royalty costs — non-accretive in margin terms.

### Heuristic Validation

A simple heuristic — "user has >50% of sessions in 3-5 AM window" — catches **31 users, all 31 labeled fraud**. 100% precision on this narrow slice, but only 31 of 482 fraud-flagged users (6% recall), suggesting the fraud flag is consistent with obvious bot behaviour and reusable for rule-based detection.

### Data Quality ✅

- **Zero orphan foreign keys** across all fact tables.
- **Revenue formulas validated** against spec (max diff <$0.00005).
- **No violations** of "paid tier requires ≥30s for revenue" rule.
- **35.3% of sessions** have tier different from user's current tier → **expected** (sessions capture as-of-event tier).
- **9.4% of sessions are roaming** (outside home country) → reasonable for a 4-year window.

---

## 🎯 Opportunity Sizing (Preliminary)

### Churn Mitigation
- Current churn run-rate ≈ 13 events / month, ~$50 MRR lost per month.
- If pre-churn trigger recovers even 25% of at-risk MRR, ~$12-15/month saved — at scale of 10-100x this dataset, meaningful.

### Heavy Free Conversion
- Heavy free users (~80 in this dataset) already convert at 74.7%.
- Closing the conversion gap in light free users (49.6% → 60%) would add ~24 paying users → ~$300/month MRR.

### Fraud Remediation
- Removing bot listening cleans up royalty attribution, ad-impression inventory, and cohort LTV accuracy.
- This is a platform hygiene intervention, not a revenue play.

### Market Investment (UK, Japan)
- UK and Japan have lowest paid share — each 1 percentage point of paid-share uplift ≈ 1 user/country upgrade ≈ $12/month MRR.

---

## 📋 Next Steps

1. Build interactive dashboard (fase 2) covering 6 tabs: Executive / Revenue / Listening / Content / Users / Fraud.
2. Deep-dive leading-indicator analysis with non-fraud subset only to confirm engagement→retention signal.
3. Model heavy-free-user conversion: what differentiates converters from non-converters among heavy free users.
4. Validate seasonality: is December spike renewal-driven or campaign-driven?
