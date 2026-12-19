"""
02 - Listening Behaviour Analysis
==================================
Tujuan:
- Temporal patterns (hourly, daily, monthly, seasonal)
- Engagement by tier, country, age, device
- Skip behaviour deep dive
- New artist discovery patterns
- Heavy vs light user segmentation
- Session duration distribution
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
users = read_csv(DATA_DIR / "dim_user.csv")
devices = read_csv(DATA_DIR / "dim_device.csv")
genres = read_csv(DATA_DIR / "dim_genre.csv")
countries = read_csv(DATA_DIR / "dim_country.csv")

fls["listen_start_ts"] = pd.to_datetime(fls["listen_start_ts"])
fls["hour"] = fls["listen_start_ts"].dt.hour
fls["year_month"] = fls["listen_start_ts"].dt.to_period("M").astype(str)
fls["year"] = fls["listen_start_ts"].dt.year

# Merge user info
fls = fls.merge(users[["user_id", "age", "gender", "is_fraud_cluster"]], on="user_id", how="left")
fls = fls.merge(devices[["device_id", "device_type"]], on="device_id", how="left")

genre_map = genres.set_index("genre_id")["genre_name"]
fls["genre_name"] = fls["genre_id"].map(genre_map)

print("=" * 60)
print("02 - LISTENING BEHAVIOUR ANALYSIS")
print("=" * 60)

# ============================================================
# 1. HOURLY PATTERNS
# ============================================================
print("\n" + "=" * 60)
print("1. HOURLY LISTENING PATTERNS")
print("=" * 60)

hourly = fls.groupby("hour").agg(
    sessions=("session_id", "count"),
    avg_duration=("listen_seconds", "mean"),
    skip_rate=("skipped", "mean"),
    avg_revenue=("estimated_revenue_usd", "mean"),
).reset_index()
hourly["session_share_pct"] = (hourly["sessions"] / hourly["sessions"].sum() * 100).round(1)

print("\n  Hour  Sessions  Share%  Avg_Dur(s)  Skip%  Avg_Rev($)")
print("  " + "-" * 60)
for _, r in hourly.iterrows():
    print(f"  {r['hour']:>4}  {r['sessions']:>8,}  {r['session_share_pct']:>5.1f}%  "
          f"{r['avg_duration']:>10.1f}  {r['skip_rate']*100:>5.1f}  {r['avg_revenue']:>10.4f}")

# ============================================================
# 2. DAY OF WEEK PATTERNS
# ============================================================
print("\n" + "=" * 60)
print("2. DAY OF WEEK PATTERNS")
print("=" * 60)

day_order = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
daily = fls.groupby("session_weekday").agg(
    sessions=("session_id", "count"),
    avg_duration=("listen_seconds", "mean"),
    skip_rate=("skipped", "mean"),
    unique_users=("user_id", "nunique"),
).reset_index()
daily["session_weekday"] = pd.Categorical(daily["session_weekday"], categories=day_order, ordered=True)
daily = daily.sort_values("session_weekday")
daily["session_share_pct"] = (daily["sessions"] / daily["sessions"].sum() * 100).round(1)

print("\n  Day          Sessions  Share%  Avg_Dur(s)  Skip%  Users")
print("  " + "-" * 60)
for _, r in daily.iterrows():
    print(f"  {r['session_weekday']:12s}  {r['sessions']:>8,}  {r['session_share_pct']:>5.1f}%  "
          f"{r['avg_duration']:>10.1f}  {r['skip_rate']*100:>5.1f}  {r['unique_users']:>5}")

# ============================================================
# 3. ENGAGEMENT BY TIER
# ============================================================
print("\n" + "=" * 60)
print("3. ENGAGEMENT BY TIER")
print("=" * 60)

tier_eng = fls.groupby("subscription_tier").agg(
    sessions=("session_id", "count"),
    unique_users=("user_id", "nunique"),
    avg_duration=("listen_seconds", "mean"),
    median_duration=("listen_seconds", "median"),
    skip_rate=("skipped", "mean"),
    discovery_rate=("new_artist_discovered", "mean"),
    total_revenue=("estimated_revenue_usd", "sum"),
    total_hours=("listen_seconds", lambda x: x.sum() / 3600),
).reset_index()
tier_eng["sessions_per_user"] = (tier_eng["sessions"] / tier_eng["unique_users"]).round(1)
tier_eng["hours_per_user"] = (tier_eng["total_hours"] / tier_eng["unique_users"]).round(2)

print(tier_eng.to_string(index=False))

# ============================================================
# 4. ENGAGEMENT BY AGE GROUP
# ============================================================
print("\n" + "=" * 60)
print("4. ENGAGEMENT BY AGE GROUP")
print("=" * 60)

fls["age_group"] = pd.cut(fls["age"], bins=[0, 18, 25, 35, 45, 55, 100],
                           labels=["<18", "18-25", "26-35", "36-45", "46-55", "55+"])

age_eng = fls.groupby("age_group", observed=True).agg(
    sessions=("session_id", "count"),
    unique_users=("user_id", "nunique"),
    avg_duration=("listen_seconds", "mean"),
    skip_rate=("skipped", "mean"),
    discovery_rate=("new_artist_discovered", "mean"),
    total_revenue=("estimated_revenue_usd", "sum"),
).reset_index()
age_eng["sessions_per_user"] = (age_eng["sessions"] / age_eng["unique_users"]).round(1)
age_eng["revenue_per_user"] = (age_eng["total_revenue"] / age_eng["unique_users"]).round(4)

print(age_eng.to_string(index=False))

# ============================================================
# 5. ENGAGEMENT BY COUNTRY
# ============================================================
print("\n" + "=" * 60)
print("5. ENGAGEMENT BY COUNTRY")
print("=" * 60)

country_eng = fls.groupby("country_code").agg(
    sessions=("session_id", "count"),
    unique_users=("user_id", "nunique"),
    avg_duration=("listen_seconds", "mean"),
    skip_rate=("skipped", "mean"),
    discovery_rate=("new_artist_discovered", "mean"),
).reset_index()
country_eng = country_eng.merge(countries[["country_code", "country_name"]], on="country_code")
country_eng["sessions_per_user"] = (country_eng["sessions"] / country_eng["unique_users"]).round(1)
country_eng = country_eng.sort_values("sessions", ascending=False)

print(country_eng[["country_name", "sessions", "sessions_per_user", "avg_duration", "skip_rate", "discovery_rate"]].to_string(index=False))

# ============================================================
# 6. ENGAGEMENT BY DEVICE TYPE
# ============================================================
print("\n" + "=" * 60)
print("6. ENGAGEMENT BY DEVICE TYPE")
print("=" * 60)

device_eng = fls.groupby("device_type").agg(
    sessions=("session_id", "count"),
    unique_users=("user_id", "nunique"),
    avg_duration=("listen_seconds", "mean"),
    skip_rate=("skipped", "mean"),
    total_revenue=("estimated_revenue_usd", "sum"),
).reset_index()
device_eng["session_share_pct"] = (device_eng["sessions"] / device_eng["sessions"].sum() * 100).round(1)
device_eng["sessions_per_user"] = (device_eng["sessions"] / device_eng["unique_users"]).round(1)
device_eng = device_eng.sort_values("sessions", ascending=False)

print(device_eng.to_string(index=False))

# ============================================================
# 7. SKIP BEHAVIOUR DEEP DIVE
# ============================================================
print("\n" + "=" * 60)
print("7. SKIP BEHAVIOUR DEEP DIVE")
print("=" * 60)

# Skip rate by genre
skip_genre = fls.groupby("genre_name").agg(
    sessions=("session_id", "count"),
    skip_rate=("skipped", "mean"),
    avg_duration=("listen_seconds", "mean"),
).reset_index().sort_values("skip_rate", ascending=False)

print("\n  Skip rate by genre:")
for _, r in skip_genre.iterrows():
    print(f"    {r['genre_name']:20s}  skip: {r['skip_rate']*100:>5.1f}%  avg_dur: {r['avg_duration']:>6.1f}s  sessions: {r['sessions']:>6,}")

# Skip rate by device
skip_device = fls.groupby("device_type").agg(
    skip_rate=("skipped", "mean"),
    sessions=("session_id", "count"),
).reset_index().sort_values("skip_rate", ascending=False)

print("\n  Skip rate by device:")
for _, r in skip_device.iterrows():
    print(f"    {r['device_type']:20s}  skip: {r['skip_rate']*100:>5.1f}%  sessions: {r['sessions']:>6,}")

# Skip rate by duration bucket
fls["duration_bucket"] = pd.cut(fls["listen_seconds"],
    bins=[0, 15, 30, 60, 120, 240],
    labels=["0-15s", "16-30s", "31-60s", "61-120s", "121-240s"])

skip_duration = fls.groupby("duration_bucket", observed=True).agg(
    sessions=("session_id", "count"),
    skip_rate=("skipped", "mean"),
).reset_index()

print("\n  Skip rate by duration bucket:")
for _, r in skip_duration.iterrows():
    print(f"    {r['duration_bucket']:12s}  skip: {r['skip_rate']*100:>5.1f}%  sessions: {r['sessions']:>8,}")

# ============================================================
# 8. NEW ARTIST DISCOVERY
# ============================================================
print("\n" + "=" * 60)
print("8. NEW ARTIST DISCOVERY PATTERNS")
print("=" * 60)

# Discovery rate over time
discovery_monthly = fls.groupby("year_month").agg(
    discovery_rate=("new_artist_discovered", "mean"),
    discoveries=("new_artist_discovered", "sum"),
    sessions=("session_id", "count"),
).reset_index()

print("\n  Monthly discovery rate (sample):")
for _, r in discovery_monthly.iloc[::6].iterrows():  # every 6 months
    print(f"    {r['year_month']:10s}  rate: {r['discovery_rate']*100:>5.1f}%  "
          f"discoveries: {r['discoveries']:>5.0f}  sessions: {r['sessions']:>6,}")

# Discovery by tier
disc_tier = fls.groupby("subscription_tier")["new_artist_discovered"].mean()
print("\n  Discovery rate by tier:")
for tier, rate in disc_tier.items():
    print(f"    {tier:15s}  {rate*100:.1f}%")

# Discovery by age group
disc_age = fls.groupby("age_group", observed=True)["new_artist_discovered"].mean()
print("\n  Discovery rate by age group:")
for age, rate in disc_age.items():
    print(f"    {age:10s}  {rate*100:.1f}%")

# ============================================================
# 9. HEAVY vs LIGHT USER SEGMENTATION
# ============================================================
print("\n" + "=" * 60)
print("9. HEAVY vs LIGHT USER SEGMENTATION")
print("=" * 60)

user_stats = fls.groupby("user_id").agg(
    total_sessions=("session_id", "count"),
    total_hours=("listen_seconds", lambda x: x.sum() / 3600),
    total_revenue=("estimated_revenue_usd", "sum"),
    avg_duration=("listen_seconds", "mean"),
    skip_rate=("skipped", "mean"),
    discovery_rate=("new_artist_discovered", "mean"),
    unique_artists=("artist_id", "nunique"),
    unique_genres=("genre_id", "nunique"),
    unique_devices=("device_id", "nunique"),
).reset_index()

# Merge user demographics
user_stats = user_stats.merge(
    users[["user_id", "subscription_tier", "age", "gender", "country_code", "is_fraud_cluster"]],
    on="user_id", how="left"
)

# Segment by quartiles
user_stats["engagement_quartile"] = pd.qcut(user_stats["total_sessions"], 4,
    labels=["Light (Q1)", "Moderate (Q2)", "Active (Q3)", "Heavy (Q4)"])

quartile_stats = user_stats.groupby("engagement_quartile", observed=True).agg(
    user_count=("user_id", "count"),
    avg_sessions=("total_sessions", "mean"),
    avg_hours=("total_hours", "mean"),
    avg_revenue=("total_revenue", "mean"),
    avg_duration=("avg_duration", "mean"),
    avg_skip_rate=("skip_rate", "mean"),
    avg_discovery=("discovery_rate", "mean"),
    avg_artists=("unique_artists", "mean"),
    fraud_rate=("is_fraud_cluster", "mean"),
).reset_index()

print("\n  Engagement quartile summary:")
print(quartile_stats.to_string(index=False))

# Tier distribution per quartile
print("\n  Tier distribution per engagement quartile:")
tier_by_quartile = pd.crosstab(user_stats["engagement_quartile"], user_stats["subscription_tier"], normalize="index") * 100
print(tier_by_quartile.round(1).to_string())

# Heavy users profile (top 10%)
top_10_threshold = user_stats["total_sessions"].quantile(0.9)
heavy_users = user_stats[user_stats["total_sessions"] >= top_10_threshold]
light_users = user_stats[user_stats["total_sessions"] <= user_stats["total_sessions"].quantile(0.1)]

print(f"\n  Heavy users (top 10%, ≥{top_10_threshold:.0f} sessions): {len(heavy_users)} users")
print(f"    Avg sessions:    {heavy_users['total_sessions'].mean():.0f}")
print(f"    Avg hours:       {heavy_users['total_hours'].mean():.1f}")
print(f"    Avg revenue:     ${heavy_users['total_revenue'].mean():.2f}")
print(f"    Avg skip rate:   {heavy_users['skip_rate'].mean()*100:.1f}%")
print(f"    Fraud rate:      {heavy_users['is_fraud_cluster'].mean()*100:.1f}%")
print(f"    Tier dist:       {heavy_users['subscription_tier'].value_counts().to_dict()}")
print(f"    Avg age:         {heavy_users['age'].mean():.1f}")

print(f"\n  Light users (bottom 10%, ≤{user_stats['total_sessions'].quantile(0.1):.0f} sessions): {len(light_users)} users")
print(f"    Avg sessions:    {light_users['total_sessions'].mean():.0f}")
print(f"    Avg hours:       {light_users['total_hours'].mean():.1f}")
print(f"    Avg revenue:     ${light_users['total_revenue'].mean():.2f}")
print(f"    Avg skip rate:   {light_users['skip_rate'].mean()*100:.1f}%")
print(f"    Fraud rate:      {light_users['is_fraud_cluster'].mean()*100:.1f}%")
print(f"    Tier dist:       {light_users['subscription_tier'].value_counts().to_dict()}")
print(f"    Avg age:         {light_users['age'].mean():.1f}")

# ============================================================
# 10. GENRE PREFERENCES BY TIER & COUNTRY (over-indexing)
# ============================================================
print("\n" + "=" * 60)
print("10. GENRE OVER-INDEXING BY TIER")
print("=" * 60)

# Global genre share
global_genre_share = fls["genre_name"].value_counts(normalize=True)

# Genre share per tier
for tier in ["Free", "Premium", "Family"]:
    tier_data = fls[fls["subscription_tier"] == tier]
    tier_genre_share = tier_data["genre_name"].value_counts(normalize=True)
    over_index = (tier_genre_share / global_genre_share).dropna().sort_values(ascending=False)
    print(f"\n  {tier} tier over-index (>1.0 = over-represented):")
    for genre, idx in over_index.items():
        marker = "▲" if idx > 1.05 else ("▼" if idx < 0.95 else "─")
        print(f"    {marker} {genre:20s}  {idx:.3f}  (tier: {tier_genre_share.get(genre, 0)*100:.1f}% vs global: {global_genre_share.get(genre, 0)*100:.1f}%)")

# ============================================================
# SAVE OUTPUTS
# ============================================================
print("\n" + "=" * 60)
print("SAVING OUTPUTS")
print("=" * 60)

hourly.to_csv(OUTPUT_DIR / "hourly_patterns.csv", index=False)
print("  ✓ hourly_patterns.csv")

daily.to_csv(OUTPUT_DIR / "daily_patterns.csv", index=False)
print("  ✓ daily_patterns.csv")

tier_eng.to_csv(OUTPUT_DIR / "engagement_by_tier.csv", index=False)
print("  ✓ engagement_by_tier.csv")

age_eng.to_csv(OUTPUT_DIR / "engagement_by_age.csv", index=False)
print("  ✓ engagement_by_age.csv")

country_eng.to_csv(OUTPUT_DIR / "engagement_by_country.csv", index=False)
print("  ✓ engagement_by_country.csv")

device_eng.to_csv(OUTPUT_DIR / "engagement_by_device.csv", index=False)
print("  ✓ engagement_by_device.csv")

discovery_monthly.to_csv(OUTPUT_DIR / "discovery_monthly.csv", index=False)
print("  ✓ discovery_monthly.csv")

user_stats.to_csv(OUTPUT_DIR / "user_engagement_stats.csv", index=False)
print("  ✓ user_engagement_stats.csv")

quartile_stats.to_csv(OUTPUT_DIR / "engagement_quartiles.csv", index=False)
print("  ✓ engagement_quartiles.csv")

skip_genre.to_csv(OUTPUT_DIR / "skip_by_genre.csv", index=False)
print("  ✓ skip_by_genre.csv")

print("\n✅ Listening Behaviour analysis complete!")
