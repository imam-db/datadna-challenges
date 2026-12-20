"""
01 - Revenue & Subscription Analysis
======================================
Tujuan:
- MRR decomposition per bulan (expansion, contraction, new, churn)
- Revenue by tier, country, cohort
- Churn analysis & pre-churn signals
- Upgrade/downgrade patterns
- ARPU trends
- Simpan ke analysis/outputs/
"""

import pandas as pd
import numpy as np
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
# DATA_DIR, OUTPUT_DIR and read_csv come from scope.py: EXCLUDE_FRAUD=1 drops fraud-flagged users.
from scope import DATA_DIR, OUTPUT_DIR, read_csv

# --- Load tables ---
fls = read_csv(DATA_DIR / "fact_listening_session.csv")
fse = read_csv(DATA_DIR / "fact_subscription_event.csv")
users = read_csv(DATA_DIR / "dim_user.csv")
plans = read_csv(DATA_DIR / "dim_subscription_plan.csv")
countries = read_csv(DATA_DIR / "dim_country.csv")

fls["listen_start_ts"] = pd.to_datetime(fls["listen_start_ts"])
fse["event_ts"] = pd.to_datetime(fse["event_ts"])
fls["year_month"] = fls["listen_start_ts"].dt.to_period("M").astype(str)
fse["year_month"] = fse["event_ts"].dt.to_period("M").astype(str)

print("=" * 60)
print("01 - REVENUE & SUBSCRIPTION ANALYSIS")
print("=" * 60)

# ============================================================
# 1. MRR DECOMPOSITION PER MONTH
# ============================================================
print("\n" + "=" * 60)
print("1. MRR DECOMPOSITION PER MONTH")
print("=" * 60)

mrr_decomp = fse.groupby(["year_month", "event_type"])["mrr_change_usd"].sum().unstack(fill_value=0)
mrr_decomp = mrr_decomp.reset_index()

# Ensure all event types present
for col in ["signup", "upgrade", "downgrade", "churn", "retention"]:
    if col not in mrr_decomp.columns:
        mrr_decomp[col] = 0.0

mrr_decomp["net_new"] = mrr_decomp["signup"]
mrr_decomp["expansion"] = mrr_decomp["upgrade"]
mrr_decomp["contraction"] = mrr_decomp["downgrade"]
mrr_decomp["churned"] = mrr_decomp["churn"]
mrr_decomp["net_change"] = mrr_decomp[["signup", "upgrade", "downgrade", "churn", "retention"]].sum(axis=1)

# Calculate running MRR
mrr_decomp = mrr_decomp.sort_values("year_month")
mrr_decomp["cumulative_mrr"] = mrr_decomp["net_change"].cumsum()

print("\n  Month       Net_New  Expansion  Contraction  Churn    Net_Chg  Cumul_MRR")
print("  " + "-" * 75)
for _, r in mrr_decomp.iterrows():
    print(f"  {r['year_month']:10s}  {r['net_new']:>8.2f}  {r['expansion']:>9.2f}  "
          f"{r['contraction']:>11.2f}  {r['churned']:>7.2f}  {r['net_change']:>8.2f}  {r['cumulative_mrr']:>9.2f}")

# ============================================================
# 2. REVENUE BY TIER
# ============================================================
print("\n" + "=" * 60)
print("2. SESSION REVENUE BY TIER")
print("=" * 60)

tier_rev = fls.groupby("subscription_tier").agg(
    sessions=("session_id", "count"),
    total_revenue=("estimated_revenue_usd", "sum"),
    avg_revenue_per_session=("estimated_revenue_usd", "mean"),
    avg_duration=("listen_seconds", "mean"),
    skip_rate=("skipped", "mean"),
    unique_users=("user_id", "nunique"),
).reset_index()
tier_rev["revenue_share_pct"] = (tier_rev["total_revenue"] / tier_rev["total_revenue"].sum() * 100).round(1)
tier_rev["session_share_pct"] = (tier_rev["sessions"] / tier_rev["sessions"].sum() * 100).round(1)
tier_rev["arpu"] = (tier_rev["total_revenue"] / tier_rev["unique_users"]).round(4)

print(tier_rev.to_string(index=False))

# ============================================================
# 3. REVENUE BY COUNTRY
# ============================================================
print("\n" + "=" * 60)
print("3. SESSION REVENUE BY COUNTRY")
print("=" * 60)

country_rev = fls.groupby("country_code").agg(
    sessions=("session_id", "count"),
    total_revenue=("estimated_revenue_usd", "sum"),
    unique_users=("user_id", "nunique"),
    avg_duration=("listen_seconds", "mean"),
    skip_rate=("skipped", "mean"),
).reset_index()
country_rev = country_rev.merge(countries[["country_code", "country_name", "region"]], on="country_code")
country_rev["revenue_share_pct"] = (country_rev["total_revenue"] / country_rev["total_revenue"].sum() * 100).round(1)
country_rev["arpu"] = (country_rev["total_revenue"] / country_rev["unique_users"]).round(4)
country_rev = country_rev.sort_values("total_revenue", ascending=False)

print(country_rev[["country_name", "sessions", "total_revenue", "revenue_share_pct", "arpu", "unique_users"]].to_string(index=False))

# ============================================================
# 4. MRR BY COUNTRY (from subscription events)
# ============================================================
print("\n" + "=" * 60)
print("4. MRR CONTRIBUTION BY COUNTRY")
print("=" * 60)

# Latest event per user for current MRR
latest_events = fse.sort_values("event_ts").groupby("user_id").last().reset_index()
mrr_by_country = latest_events.groupby("country_code").agg(
    total_mrr=("mrr_after_usd", "sum"),
    paying_users=("mrr_after_usd", lambda x: (x > 0).sum()),
    avg_mrr=("mrr_after_usd", lambda x: x[x > 0].mean() if (x > 0).any() else 0),
).reset_index()
mrr_by_country = mrr_by_country.merge(countries[["country_code", "country_name"]], on="country_code")
mrr_by_country["mrr_share_pct"] = (mrr_by_country["total_mrr"] / mrr_by_country["total_mrr"].sum() * 100).round(1)
mrr_by_country = mrr_by_country.sort_values("total_mrr", ascending=False)

print(mrr_by_country[["country_name", "total_mrr", "mrr_share_pct", "paying_users", "avg_mrr"]].to_string(index=False))

# ============================================================
# 5. CHURN ANALYSIS
# ============================================================
print("\n" + "=" * 60)
print("5. CHURN ANALYSIS")
print("=" * 60)

churn = fse[fse["event_type"] == "churn"].copy()
churn["year_month"] = churn["event_ts"].dt.to_period("M").astype(str)

# Monthly churn count and revenue lost
monthly_churn = churn.groupby("year_month").agg(
    churn_count=("event_id", "count"),
    revenue_lost=("mrr_change_usd", "sum"),
).reset_index()

print("\n  Monthly churn events & revenue lost:")
print("  Month       Count   Revenue_Lost($)")
print("  " + "-" * 40)
for _, r in monthly_churn.iterrows():
    print(f"  {r['year_month']:10s}  {r['churn_count']:>5}   {r['revenue_lost']:>12.2f}")

# Churn by from_tier
print("\n  Churn by from_tier:")
churn_by_tier = churn.groupby("from_tier").agg(
    count=("event_id", "count"),
    total_lost=("mrr_change_usd", "sum"),
    avg_lost=("mrr_change_usd", "mean"),
).reset_index()
print(churn_by_tier.to_string(index=False))

# Churn by country
print("\n  Churn by country:")
churn_by_country = churn.groupby("country_code").agg(
    count=("event_id", "count"),
    total_lost=("mrr_change_usd", "sum"),
).reset_index()
churn_by_country = churn_by_country.merge(countries[["country_code", "country_name"]], on="country_code")
churn_by_country = churn_by_country.sort_values("count", ascending=False)
print(churn_by_country[["country_name", "count", "total_lost"]].to_string(index=False))

# ============================================================
# 6. UPGRADE / DOWNGRADE PATTERNS
# ============================================================
print("\n" + "=" * 60)
print("6. UPGRADE / DOWNGRADE PATTERNS")
print("=" * 60)

upgrades = fse[fse["event_type"] == "upgrade"]
downgrades = fse[fse["event_type"] == "downgrade"]

print("\n  Upgrade paths:")
up_paths = upgrades.groupby(["from_tier", "to_tier"]).agg(
    count=("event_id", "count"),
    avg_mrr_change=("mrr_change_usd", "mean"),
).reset_index().sort_values("count", ascending=False)
print(up_paths.to_string(index=False))

print("\n  Downgrade paths:")
down_paths = downgrades.groupby(["from_tier", "to_tier"]).agg(
    count=("event_id", "count"),
    avg_mrr_change=("mrr_change_usd", "mean"),
).reset_index().sort_values("count", ascending=False)
print(down_paths.to_string(index=False))

# ============================================================
# 7. MONTHLY ARPU TRENDS
# ============================================================
print("\n" + "=" * 60)
print("7. MONTHLY ARPU TRENDS (session revenue)")
print("=" * 60)

monthly_arpu = fls.groupby("year_month").agg(
    total_revenue=("estimated_revenue_usd", "sum"),
    unique_users=("user_id", "nunique"),
).reset_index()
monthly_arpu["arpu"] = (monthly_arpu["total_revenue"] / monthly_arpu["unique_users"]).round(4)

print("\n  Month       Revenue($)  Users   ARPU($)")
print("  " + "-" * 45)
for _, r in monthly_arpu.iterrows():
    print(f"  {r['year_month']:10s}  {r['total_revenue']:>10.2f}  {r['unique_users']:>5}  {r['arpu']:>7.4f}")

# ============================================================
# 8. SUBSCRIPTION TIER MIGRATION MATRIX
# ============================================================
print("\n" + "=" * 60)
print("8. TIER MIGRATION MATRIX (all events)")
print("=" * 60)

# Exclude signups (no from_tier)
migrations = fse[fse["from_tier"].notna()].copy()
migration_matrix = pd.crosstab(migrations["from_tier"], migrations["to_tier"], margins=True)
print(migration_matrix)

# ============================================================
# 9. COHORT ANALYSIS - Signup cohort revenue & retention
# ============================================================
print("\n" + "=" * 60)
print("9. SIGNUP COHORT ANALYSIS")
print("=" * 60)

signups = fse[fse["event_type"] == "signup"].copy()
signups["signup_quarter"] = signups["event_ts"].dt.to_period("Q").astype(str)

# Cohort size
cohort_size = signups.groupby("signup_quarter")["user_id"].nunique().reset_index()
cohort_size.columns = ["signup_quarter", "cohort_size"]

# For each cohort, check how many churned
churn_users = set(churn["user_id"])
signups["has_churned"] = signups["user_id"].isin(churn_users)

cohort_churn = signups.groupby("signup_quarter").agg(
    cohort_size=("user_id", "nunique"),
    churned_count=("has_churned", "sum"),
).reset_index()
cohort_churn["churn_rate_pct"] = (cohort_churn["churned_count"] / cohort_churn["cohort_size"] * 100).round(1)

# Cohort MRR (current MRR from users in each cohort)
signup_users = signups[["user_id", "signup_quarter"]].drop_duplicates()
cohort_mrr = signup_users.merge(latest_events[["user_id", "mrr_after_usd"]], on="user_id", how="left")
cohort_mrr_agg = cohort_mrr.groupby("signup_quarter").agg(
    current_mrr=("mrr_after_usd", "sum"),
    avg_mrr=("mrr_after_usd", "mean"),
).reset_index()

cohort_summary = cohort_churn.merge(cohort_mrr_agg, on="signup_quarter")

print("\n  Quarter     Size  Churned  Churn%  Current_MRR  Avg_MRR")
print("  " + "-" * 60)
for _, r in cohort_summary.iterrows():
    print(f"  {r['signup_quarter']:10s}  {r['cohort_size']:>4}  {r['churned_count']:>7}  "
          f"{r['churn_rate_pct']:>5.1f}%  {r['current_mrr']:>11.2f}  {r['avg_mrr']:>7.2f}")

# ============================================================
# 10. PRE-CHURN LISTENING BEHAVIOR
# ============================================================
print("\n" + "=" * 60)
print("10. PRE-CHURN LISTENING BEHAVIOR (leading indicators)")
print("=" * 60)

# Paid cancellations only (churn from Premium or Family): most churn events are Free-to-Free records
# with no MRR, and most users keep listening after one (08_early_listeners.py). Only sessions on a paid
# tier count, so the comparison is between paying listeners.
paid_churn = churn[churn["from_tier"] != "Free"]
churn_dates = paid_churn[["user_id", "event_ts"]].rename(columns={"event_ts": "churn_date"})
paid_fls = fls[fls["subscription_tier"] != "Free"]

# For users who cancelled a paid plan, compare listening 90 days before vs 90-180 days before
churn_listening = paid_fls.merge(churn_dates, on="user_id", how="inner")
churn_listening["days_before_churn"] = (churn_listening["churn_date"] - churn_listening["listen_start_ts"]).dt.days

# Period: 0-90 days before churn vs 90-180 days before
pre_churn_90 = churn_listening[(churn_listening["days_before_churn"] >= 0) & (churn_listening["days_before_churn"] < 90)]
pre_churn_180 = churn_listening[(churn_listening["days_before_churn"] >= 90) & (churn_listening["days_before_churn"] < 180)]

def listening_stats(df, label):
    if len(df) == 0:
        print(f"\n  {label}: No data")
        return {}
    stats = {
        "sessions_per_user": round(df.groupby("user_id").size().mean(), 1),
        "avg_duration_sec": round(df["listen_seconds"].mean(), 1),
        "skip_rate_pct": round(df["skipped"].mean() * 100, 1),
        "avg_revenue_per_user": round(df.groupby("user_id")["estimated_revenue_usd"].sum().mean(), 4),
        "unique_users": df["user_id"].nunique(),
    }
    print(f"\n  {label}:")
    for k, v in stats.items():
        print(f"    {k:30s} → {v}")
    return stats

stats_90 = listening_stats(pre_churn_90, "0-90 days before churn")
stats_180 = listening_stats(pre_churn_180, "90-180 days before churn")

# Compare with paying users who never cancelled a paid plan, paid-tier sessions, last 90 days of data
non_churn_users = set(users["user_id"]) - set(paid_churn["user_id"])
non_churn_listening = paid_fls[paid_fls["user_id"].isin(non_churn_users)]
# Last 90 days of data
max_date = fls["listen_start_ts"].max()
non_churn_recent = non_churn_listening[non_churn_listening["listen_start_ts"] >= (max_date - pd.Timedelta(days=90))]
stats_non_churn = listening_stats(non_churn_recent, "Non-churned users (last 90 days)")

# ============================================================
# 11. TRIGGER CONTEXT ANALYSIS
# ============================================================
print("\n" + "=" * 60)
print("11. TRIGGER CONTEXT ANALYSIS")
print("=" * 60)

trigger_dist = fse.groupby(["event_type", "trigger_context"]).size().reset_index(name="count")
trigger_dist = trigger_dist.sort_values(["event_type", "count"], ascending=[True, False])

for event_type in ["signup", "upgrade", "downgrade", "churn"]:
    subset = trigger_dist[trigger_dist["event_type"] == event_type]
    if len(subset) > 0:
        print(f"\n  {event_type.upper()}:")
        for _, r in subset.iterrows():
            print(f"    {r['trigger_context']:40s} → {r['count']:>5}")

# ============================================================
# SAVE OUTPUTS
# ============================================================
print("\n" + "=" * 60)
print("SAVING OUTPUTS")
print("=" * 60)

# MRR decomposition
mrr_decomp_out = mrr_decomp[["year_month", "net_new", "expansion", "contraction", "churned", "net_change", "cumulative_mrr"]].copy()
mrr_decomp_out.to_csv(OUTPUT_DIR / "mrr_decomposition.csv", index=False)
print("  ✓ mrr_decomposition.csv")

# Revenue by tier
tier_rev.to_csv(OUTPUT_DIR / "revenue_by_tier.csv", index=False)
print("  ✓ revenue_by_tier.csv")

# Revenue by country
country_rev.to_csv(OUTPUT_DIR / "revenue_by_country.csv", index=False)
print("  ✓ revenue_by_country.csv")

# MRR by country
mrr_by_country.to_csv(OUTPUT_DIR / "mrr_by_country.csv", index=False)
print("  ✓ mrr_by_country.csv")

# Monthly churn
monthly_churn.to_csv(OUTPUT_DIR / "monthly_churn.csv", index=False)
print("  ✓ monthly_churn.csv")

# Cohort summary
cohort_summary.to_csv(OUTPUT_DIR / "cohort_summary.csv", index=False)
print("  ✓ cohort_summary.csv")

# Monthly ARPU
monthly_arpu.to_csv(OUTPUT_DIR / "monthly_arpu.csv", index=False)
print("  ✓ monthly_arpu.csv")

# Migration matrix
migration_matrix.to_csv(OUTPUT_DIR / "tier_migration_matrix.csv")
print("  ✓ tier_migration_matrix.csv")

# Pre-churn behavior
pre_churn_data = {
    "0_90_days_before_churn": stats_90,
    "90_180_days_before_churn": stats_180,
    "non_churned_last_90_days": stats_non_churn,
}
with open(OUTPUT_DIR / "pre_churn_behavior.json", "w") as f:
    json.dump(pre_churn_data, f, indent=2)
print("  ✓ pre_churn_behavior.json")

# Upgrade/downgrade paths
up_paths.to_csv(OUTPUT_DIR / "upgrade_paths.csv", index=False)
down_paths.to_csv(OUTPUT_DIR / "downgrade_paths.csv", index=False)
print("  ✓ upgrade_paths.csv")
print("  ✓ downgrade_paths.csv")

print("\n✅ Revenue & Subscription analysis complete!")
