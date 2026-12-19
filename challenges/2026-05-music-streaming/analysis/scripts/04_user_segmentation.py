"""
04 - User Segmentation & Cohort Analysis
==========================================
Tujuan:
- Demographic segmentation (age, gender, country)
- Signup cohort retention curves
- Heavy free users → paid conversion analysis
- User lifetime value (LTV) estimation
- Engagement → retention correlation
"""

import pandas as pd
import numpy as np
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
# DATA_DIR, OUTPUT_DIR and read_csv come from scope.py: EXCLUDE_FRAUD=1 drops fraud-flagged users.
from scope import DATA_DIR, OUTPUT_DIR, read_csv

# --- Load ---
fls = read_csv(DATA_DIR / "fact_listening_session.csv")
fse = read_csv(DATA_DIR / "fact_subscription_event.csv")
users = read_csv(DATA_DIR / "dim_user.csv")
plans = read_csv(DATA_DIR / "dim_subscription_plan.csv")
countries = read_csv(DATA_DIR / "dim_country.csv")

fls["listen_start_ts"] = pd.to_datetime(fls["listen_start_ts"])
fse["event_ts"] = pd.to_datetime(fse["event_ts"])
users["account_created"] = pd.to_datetime(users["account_created"])

print("=" * 60)
print("04 - USER SEGMENTATION & COHORT ANALYSIS")
print("=" * 60)

# ============================================================
# 1. DEMOGRAPHIC OVERVIEW
# ============================================================
print("\n" + "=" * 60)
print("1. DEMOGRAPHIC OVERVIEW")
print("=" * 60)

print("\n  Age distribution:")
users["age_group"] = pd.cut(users["age"], bins=[0, 18, 25, 35, 45, 55, 100],
                             labels=["<18", "18-25", "26-35", "36-45", "46-55", "55+"])
age_dist = users["age_group"].value_counts().sort_index()
for age, count in age_dist.items():
    pct = count / len(users) * 100
    print(f"    {age:8s}  {count:>4} users ({pct:.1f}%)")

print("\n  Gender distribution:")
gender_dist = users["gender"].value_counts()
for g, count in gender_dist.items():
    pct = count / len(users) * 100
    print(f"    {g:20s}  {count:>4} users ({pct:.1f}%)")

print("\n  Country distribution:")
country_dist = users["country_code"].value_counts()
country_map = countries.set_index("country_code")["country_name"]
for c, count in country_dist.items():
    pct = count / len(users) * 100
    print(f"    {country_map[c]:18s} ({c})  {count:>4} users ({pct:.1f}%)")

print("\n  Subscription tier distribution:")
tier_dist = users["subscription_tier"].value_counts()
for t, count in tier_dist.items():
    pct = count / len(users) * 100
    print(f"    {t:15s}  {count:>4} users ({pct:.1f}%)")

print("\n  Device OS distribution:")
os_dist = users["device_os"].value_counts()
for os_name, count in os_dist.items():
    pct = count / len(users) * 100
    print(f"    {os_name:15s}  {count:>4} users ({pct:.1f}%)")

# ============================================================
# 2. TIER × COUNTRY CROSS-TAB
# ============================================================
print("\n" + "=" * 60)
print("2. TIER × COUNTRY DISTRIBUTION (% of country)")
print("=" * 60)

tier_country = pd.crosstab(users["country_code"], users["subscription_tier"], normalize="index") * 100
tier_country.index = [country_map.get(c, c) for c in tier_country.index]
print(tier_country.round(1).to_string())

print("\n  Paid share (Premium + Family) by country:")
paid_share = (tier_country["Premium"] + tier_country["Family"]).sort_values(ascending=False)
for c, s in paid_share.items():
    print(f"    {c:20s}  {s:.1f}%")

# ============================================================
# 3. TIER × AGE CROSS-TAB
# ============================================================
print("\n" + "=" * 60)
print("3. TIER × AGE DISTRIBUTION")
print("=" * 60)

tier_age = pd.crosstab(users["age_group"], users["subscription_tier"], normalize="index") * 100
print(tier_age.round(1).to_string())

# ============================================================
# 4. LIFETIME VALUE (LTV) ESTIMATION
# ============================================================
print("\n" + "=" * 60)
print("4. USER LIFETIME VALUE (LTV)")
print("=" * 60)

# Session revenue per user
user_session_rev = fls.groupby("user_id")["estimated_revenue_usd"].sum().reset_index()
user_session_rev.columns = ["user_id", "session_revenue"]

# Tenure
user_tenure = users[["user_id", "account_created", "subscription_tier"]].copy()
max_date = fls["listen_start_ts"].max()
user_tenure["tenure_months"] = ((max_date - user_tenure["account_created"]).dt.days / 30).round(1)

# Subscription revenue: sum of mrr_after × days_on_mrr / 30 for each event
user_events_sorted = fse.sort_values(["user_id", "event_ts"]).copy()
user_events_sorted["next_event_date"] = user_events_sorted.groupby("user_id")["event_ts"].shift(-1)
user_events_sorted["next_event_date"] = user_events_sorted["next_event_date"].fillna(max_date)
user_events_sorted["days_on_mrr"] = (user_events_sorted["next_event_date"] - user_events_sorted["event_ts"]).dt.days
user_events_sorted["revenue_contribution"] = user_events_sorted["mrr_after_usd"] * (user_events_sorted["days_on_mrr"] / 30)

user_sub_rev = user_events_sorted.groupby("user_id")["revenue_contribution"].sum().reset_index()
user_sub_rev.columns = ["user_id", "subscription_revenue"]

# Combine
ltv = users[["user_id", "subscription_tier", "country_code", "age_group", "is_fraud_cluster"]].copy()
ltv = ltv.merge(user_tenure[["user_id", "tenure_months"]], on="user_id")
ltv = ltv.merge(user_session_rev, on="user_id", how="left")
ltv = ltv.merge(user_sub_rev, on="user_id", how="left")
ltv["session_revenue"] = ltv["session_revenue"].fillna(0)
ltv["subscription_revenue"] = ltv["subscription_revenue"].fillna(0)
ltv["total_ltv"] = ltv["session_revenue"] + ltv["subscription_revenue"]

# LTV by tier
print("\n  LTV by tier:")
ltv_tier = ltv.groupby("subscription_tier").agg(
    user_count=("user_id", "count"),
    avg_tenure=("tenure_months", "mean"),
    avg_session_rev=("session_revenue", "mean"),
    avg_sub_rev=("subscription_revenue", "mean"),
    avg_total_ltv=("total_ltv", "mean"),
    total_ltv=("total_ltv", "sum"),
).reset_index()
print(ltv_tier.to_string(index=False))

# LTV by country
print("\n  LTV by country:")
ltv_country = ltv.groupby("country_code").agg(
    user_count=("user_id", "count"),
    avg_ltv=("total_ltv", "mean"),
    total_ltv=("total_ltv", "sum"),
).reset_index()
ltv_country["country_name"] = ltv_country["country_code"].map(country_map)
ltv_country = ltv_country.sort_values("avg_ltv", ascending=False)
print(ltv_country[["country_name", "user_count", "avg_ltv", "total_ltv"]].to_string(index=False))

# LTV by age
print("\n  LTV by age group:")
ltv_age = ltv.groupby("age_group", observed=True).agg(
    user_count=("user_id", "count"),
    avg_ltv=("total_ltv", "mean"),
    total_ltv=("total_ltv", "sum"),
).reset_index()
print(ltv_age.to_string(index=False))

# Fraud vs non-fraud LTV
print("\n  LTV: fraud vs non-fraud:")
ltv_fraud = ltv.groupby("is_fraud_cluster").agg(
    user_count=("user_id", "count"),
    avg_session_rev=("session_revenue", "mean"),
    avg_sub_rev=("subscription_revenue", "mean"),
    avg_total_ltv=("total_ltv", "mean"),
    total_ltv=("total_ltv", "sum"),
).reset_index()
print(ltv_fraud.to_string(index=False))

# ============================================================
# 5. HEAVY FREE USER → PAID CONVERSION
# ============================================================
print("\n" + "=" * 60)
print("5. HEAVY FREE USER CONVERSION ANALYSIS")
print("=" * 60)

# Users who started as Free (from signup events)
signup_events = fse[fse["event_type"] == "signup"].copy()
free_signups = signup_events[signup_events["to_tier"] == "Free"][["user_id", "event_ts"]]
free_signups.columns = ["user_id", "signup_date"]

# Did they upgrade?
upgrades = fse[fse["event_type"] == "upgrade"][["user_id", "event_ts", "to_tier"]]
upgrades.columns = ["user_id", "upgrade_date", "upgraded_to_tier"]
# First upgrade per user
first_upgrade = upgrades.sort_values("upgrade_date").groupby("user_id").first().reset_index()

free_journey = free_signups.merge(first_upgrade, on="user_id", how="left")
free_journey["upgraded"] = free_journey["upgrade_date"].notna()
free_journey["days_to_upgrade"] = (free_journey["upgrade_date"] - free_journey["signup_date"]).dt.days

# Count Free signups' engagement before upgrade (or all-time if not upgraded)
fls_merged = fls.merge(free_journey, on="user_id", how="inner")
fls_merged["before_upgrade"] = (fls_merged["upgrade_date"].isna()) | \
                                (fls_merged["listen_start_ts"] < fls_merged["upgrade_date"])
# Filter pre-upgrade sessions
pre_upgrade_sessions = fls_merged[fls_merged["before_upgrade"]]

pre_engagement = pre_upgrade_sessions.groupby(["user_id", "upgraded"]).agg(
    pre_sessions=("session_id", "count"),
    pre_hours=("listen_seconds", lambda x: x.sum() / 3600),
    pre_avg_duration=("listen_seconds", "mean"),
    pre_skip_rate=("skipped", "mean"),
    pre_discovery_rate=("new_artist_discovered", "mean"),
).reset_index()

# Compare upgraded vs not
print("\n  Free signups - engagement before conversion (upgraded vs not):")
comparison = pre_engagement.groupby("upgraded").agg(
    user_count=("user_id", "count"),
    avg_pre_sessions=("pre_sessions", "mean"),
    median_pre_sessions=("pre_sessions", "median"),
    avg_pre_hours=("pre_hours", "mean"),
    avg_duration=("pre_avg_duration", "mean"),
    avg_skip_rate=("pre_skip_rate", "mean"),
    avg_discovery=("pre_discovery_rate", "mean"),
).reset_index()
print(comparison.to_string(index=False))

# Heavy free threshold (top 25% of free users by sessions)
# Use user's current tier (from dim_user) to define Free users
free_user_ids = set(users[users["subscription_tier"] == "Free"]["user_id"])
free_only = fls[fls["user_id"].isin(free_user_ids)]
free_user_sessions = free_only.groupby("user_id").size()
heavy_threshold = free_user_sessions.quantile(0.75)
print(f"\n  Heavy free user threshold (top 25% sessions): ≥{heavy_threshold:.0f} sessions")

# What % of heavy free users upgrade?
heavy_free_users = set(free_user_sessions[free_user_sessions >= heavy_threshold].index)
light_free_users = set(free_user_sessions[free_user_sessions < heavy_threshold].index)

upgraded_users = set(first_upgrade["user_id"].values)

heavy_converted = len(heavy_free_users & upgraded_users) / len(heavy_free_users) * 100 if heavy_free_users else 0
light_converted = len(light_free_users & upgraded_users) / len(light_free_users) * 100 if light_free_users else 0

print(f"  Heavy free → upgrade rate:  {heavy_converted:.1f}% ({len(heavy_free_users & upgraded_users)} of {len(heavy_free_users)})")
print(f"  Light free → upgrade rate:  {light_converted:.1f}% ({len(light_free_users & upgraded_users)} of {len(light_free_users)})")

# ============================================================
# 6. COHORT RETENTION CURVE
# ============================================================
print("\n" + "=" * 60)
print("6. SIGNUP COHORT RETENTION CURVE")
print("=" * 60)

# Group signups by quarter
signup_events["signup_quarter"] = signup_events["event_ts"].dt.to_period("Q").astype(str)

# For each user, check churn event
churn_events = fse[fse["event_type"] == "churn"][["user_id", "event_ts"]].copy()
churn_events.columns = ["user_id", "churn_date"]
first_churn = churn_events.sort_values("churn_date").groupby("user_id").first().reset_index()

cohort_data = signup_events[["user_id", "event_ts", "signup_quarter"]].copy()
cohort_data.columns = ["user_id", "signup_date", "signup_quarter"]
cohort_data = cohort_data.merge(first_churn, on="user_id", how="left")
cohort_data["tenure_days"] = (cohort_data["churn_date"] - cohort_data["signup_date"]).dt.days
# For non-churned: tenure = max_date - signup
cohort_data.loc[cohort_data["churn_date"].isna(), "tenure_days"] = \
    (max_date - cohort_data.loc[cohort_data["churn_date"].isna(), "signup_date"]).dt.days

# Retention at various points (30, 90, 180, 365 days)
def cohort_retention(cohort_data, milestones=[30, 90, 180, 365, 730]):
    result = []
    for cohort_q, grp in cohort_data.groupby("signup_quarter"):
        cohort_size = len(grp)
        row = {"signup_quarter": cohort_q, "cohort_size": cohort_size}
        for m in milestones:
            eligible = grp[grp["tenure_days"].fillna(0) >= 0]  # all
            # Active at milestone = either not churned or churned after milestone
            active = ((grp["churn_date"].isna()) | \
                      ((grp["churn_date"] - grp["signup_date"]).dt.days >= m))
            # Also need data window to reach that milestone
            has_time = ((max_date - grp["signup_date"]).dt.days >= m)
            retention = (active & has_time).sum() / has_time.sum() * 100 if has_time.sum() > 0 else np.nan
            row[f"retention_{m}d"] = round(retention, 1) if not np.isnan(retention) else "N/A"
        result.append(row)
    return pd.DataFrame(result)

retention_df = cohort_retention(cohort_data)
print("\n  Cohort retention at 30/90/180/365/730 days:")
print(retention_df.to_string(index=False))

# ============================================================
# 7. ENGAGEMENT → RETENTION CORRELATION
# ============================================================
print("\n" + "=" * 60)
print("7. ENGAGEMENT → RETENTION CORRELATION")
print("=" * 60)

# Bucket users by first-90-day engagement, see churn rate
signup_map = signup_events[["user_id", "event_ts"]].rename(columns={"event_ts": "signup_date"})
fls_with_signup = fls.merge(signup_map, on="user_id", how="left")
fls_with_signup["days_since_signup"] = (fls_with_signup["listen_start_ts"] - fls_with_signup["signup_date"]).dt.days

# Sessions in first 90 days per user
first_90 = fls_with_signup[(fls_with_signup["days_since_signup"] >= 0) & (fls_with_signup["days_since_signup"] < 90)]
first_90_stats = first_90.groupby("user_id").agg(
    sessions_90d=("session_id", "count"),
    hours_90d=("listen_seconds", lambda x: x.sum() / 3600),
    skip_rate_90d=("skipped", "mean"),
).reset_index()

# Merge with churn status
first_90_stats["churned"] = first_90_stats["user_id"].isin(set(first_churn["user_id"]))

# Bucket by sessions in first 90d
first_90_stats["engagement_bucket"] = pd.qcut(first_90_stats["sessions_90d"], 4,
    labels=["Low (Q1)", "Med-Low (Q2)", "Med-High (Q3)", "High (Q4)"], duplicates="drop")

churn_by_engagement = first_90_stats.groupby("engagement_bucket", observed=True).agg(
    user_count=("user_id", "count"),
    avg_sessions_90d=("sessions_90d", "mean"),
    avg_hours_90d=("hours_90d", "mean"),
    churned_count=("churned", "sum"),
    churn_rate=("churned", "mean"),
).reset_index()

print("\n  Churn rate by first-90-day engagement:")
print(churn_by_engagement.to_string(index=False))

# ============================================================
# 8. FAMILY ACCOUNT ANALYSIS
# ============================================================
print("\n" + "=" * 60)
print("8. FAMILY ACCOUNT ANALYSIS")
print("=" * 60)

family_users = users[users["subscription_tier"] == "Family"]
heads = family_users[family_users["family_account_id"].isna()]
members = family_users[family_users["family_account_id"].notna()]

print(f"\n  Family users total:   {len(family_users)}")
print(f"  Family heads:         {len(heads)}")
print(f"  Family members:       {len(members)}")
print(f"  Members per head:     {len(members) / len(heads):.2f}")

# Family engagement
family_sessions = fls[fls["subscription_tier"] == "Family"]
head_ids = set(heads["user_id"])
member_ids = set(members["user_id"])

head_stats = family_sessions[family_sessions["user_id"].isin(head_ids)].groupby("user_id").agg(
    sessions=("session_id", "count"),
    hours=("listen_seconds", lambda x: x.sum() / 3600),
).mean()

member_stats = family_sessions[family_sessions["user_id"].isin(member_ids)].groupby("user_id").agg(
    sessions=("session_id", "count"),
    hours=("listen_seconds", lambda x: x.sum() / 3600),
).mean()

print(f"\n  Avg sessions per head:    {head_stats['sessions']:.0f}")
print(f"  Avg hours per head:       {head_stats['hours']:.1f}")
print(f"  Avg sessions per member:  {member_stats['sessions']:.0f}")
print(f"  Avg hours per member:     {member_stats['hours']:.1f}")

# ============================================================
# SAVE OUTPUTS
# ============================================================
print("\n" + "=" * 60)
print("SAVING OUTPUTS")
print("=" * 60)

# LTV per user
ltv.to_csv(OUTPUT_DIR / "ltv_per_user.csv", index=False)
print("  ✓ ltv_per_user.csv")

# LTV aggregations
ltv_tier.to_csv(OUTPUT_DIR / "ltv_by_tier.csv", index=False)
ltv_country.to_csv(OUTPUT_DIR / "ltv_by_country.csv", index=False)
ltv_age.to_csv(OUTPUT_DIR / "ltv_by_age.csv", index=False)
ltv_fraud.to_csv(OUTPUT_DIR / "ltv_by_fraud.csv", index=False)
print("  ✓ ltv_by_tier/country/age/fraud.csv")

# Tier × country
tier_country.to_csv(OUTPUT_DIR / "tier_by_country.csv")
tier_age.to_csv(OUTPUT_DIR / "tier_by_age.csv")
print("  ✓ tier_by_country.csv, tier_by_age.csv")

# Cohort retention
retention_df.to_csv(OUTPUT_DIR / "cohort_retention.csv", index=False)
print("  ✓ cohort_retention.csv")

# Churn by engagement
churn_by_engagement.to_csv(OUTPUT_DIR / "churn_by_engagement.csv", index=False)
print("  ✓ churn_by_engagement.csv")

# Free conversion
conversion_summary = {
    "heavy_free_conversion_pct": round(heavy_converted, 1),
    "light_free_conversion_pct": round(light_converted, 1),
    "heavy_threshold_sessions": int(heavy_threshold),
    "heavy_free_users": len(heavy_free_users),
    "light_free_users": len(light_free_users),
}
with open(OUTPUT_DIR / "free_conversion.json", "w") as f:
    json.dump(conversion_summary, f, indent=2)
print("  ✓ free_conversion.json")

print("\n✅ User Segmentation analysis complete!")
