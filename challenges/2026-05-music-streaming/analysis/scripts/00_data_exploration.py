"""
00 - Data Exploration & Quality Check
======================================
Tujuan:
- Load semua 12 CSV
- Summary statistics per tabel
- Data quality check (nulls, distribusi, outliers)
- Headline numbers (total sessions, users, revenue, MRR)
- Simpan ringkasan ke analysis/outputs/
"""

import pandas as pd
import numpy as np
import json
import os
from pathlib import Path

# --- Setup paths ---
ROOT = Path(__file__).resolve().parent.parent.parent
# DATA_DIR, OUTPUT_DIR and read_csv come from scope.py: EXCLUDE_FRAUD=1 drops fraud-flagged users.
from scope import DATA_DIR, OUTPUT_DIR, read_csv

# --- Load all tables ---
print("=" * 60)
print("LOADING ALL TABLES")
print("=" * 60)

tables = {}
csv_files = sorted(DATA_DIR.glob("*.csv"))
for f in csv_files:
    name = f.stem
    df = read_csv(f)
    tables[name] = df
    print(f"  {name:30s} → {df.shape[0]:>8,} rows × {df.shape[1]:>2} cols")

print(f"\nTotal tables loaded: {len(tables)}")

# --- Table shape summary ---
print("\n" + "=" * 60)
print("TABLE SHAPES")
print("=" * 60)
shape_summary = {name: {"rows": df.shape[0], "cols": df.shape[1]} for name, df in tables.items()}
for name, info in shape_summary.items():
    print(f"  {name:30s}  {info['rows']:>8,} rows  {info['cols']:>2} cols")

# --- Null check per table ---
print("\n" + "=" * 60)
print("NULL CHECK (columns with any nulls)")
print("=" * 60)
null_report = {}
for name, df in tables.items():
    nulls = df.isnull().sum()
    nulls = nulls[nulls > 0]
    if len(nulls) > 0:
        null_report[name] = {col: int(n) for col, n in nulls.items()}
        print(f"\n  {name}:")
        for col, n in nulls.items():
            pct = n / len(df) * 100
            print(f"    {col:35s} → {n:>6,} nulls ({pct:.1f}%)")
    else:
        print(f"  {name:30s} → ✓ no nulls")

# --- Data types ---
print("\n" + "=" * 60)
print("DATA TYPES PER TABLE")
print("=" * 60)
dtype_report = {}
for name, df in tables.items():
    dtype_report[name] = {col: str(dtype) for col, dtype in df.dtypes.items()}
    print(f"\n  {name}:")
    for col, dtype in df.dtypes.items():
        print(f"    {col:35s} → {str(dtype)}")

# --- Headline Numbers ---
print("\n" + "=" * 60)
print("HEADLINE NUMBERS")
print("=" * 60)

fls = tables["fact_listening_session"]
fse = tables["fact_subscription_event"]
users = tables["dim_user"]
plans = tables["dim_subscription_plan"]

# Parse dates
fls["listen_start_ts"] = pd.to_datetime(fls["listen_start_ts"])
fse["event_ts"] = pd.to_datetime(fse["event_ts"])

headline = {}

# Total sessions & revenue
headline["total_sessions"] = int(len(fls))
headline["total_listening_hours"] = round(fls["listen_seconds"].sum() / 3600, 1)
headline["total_session_revenue_usd"] = round(fls["estimated_revenue_usd"].sum(), 2)
headline["avg_session_duration_sec"] = round(fls["listen_seconds"].mean(), 1)
headline["skip_rate_pct"] = round(fls["skipped"].mean() * 100, 1)
headline["new_artist_discovery_rate_pct"] = round(fls["new_artist_discovered"].mean() * 100, 1)

# Users
headline["total_users"] = int(len(users))
headline["fraud_flagged_users"] = int(users["is_fraud_cluster"].sum())
headline["fraud_pct"] = round(users["is_fraud_cluster"].mean() * 100, 1)

# Tier distribution
tier_dist = users["subscription_tier"].value_counts().to_dict()
headline["tier_distribution"] = tier_dist

# Subscription events
headline["total_sub_events"] = int(len(fse))
event_type_dist = fse["event_type"].value_counts().to_dict()
headline["event_type_distribution"] = {k: int(v) for k, v in event_type_dist.items()}

# MRR from subscription events
# Latest MRR = sum of mrr_after for the most recent event per user
latest_events = fse.sort_values("event_ts").groupby("user_id").last().reset_index()
headline["latest_total_mrr_usd"] = round(latest_events["mrr_after_usd"].sum(), 2)
headline["avg_mrr_per_paying_user"] = round(
    latest_events[latest_events["mrr_after_usd"] > 0]["mrr_after_usd"].mean(), 2
)

# MRR change totals
headline["total_mrr_expansion_usd"] = round(fse[fse["mrr_change_usd"] > 0]["mrr_change_usd"].sum(), 2)
headline["total_mrr_contraction_usd"] = round(fse[fse["mrr_change_usd"] < 0]["mrr_change_usd"].sum(), 2)
headline["net_mrr_change_usd"] = round(fse["mrr_change_usd"].sum(), 2)

# Churn stats
churn_events = fse[fse["event_type"] == "churn"]
headline["total_churn_events"] = int(len(churn_events))
headline["churn_revenue_lost_usd"] = round(churn_events["mrr_change_usd"].sum(), 2)

# Date range
headline["data_start"] = str(fls["listen_start_ts"].min().date())
headline["data_end"] = str(fls["listen_start_ts"].max().date())

# ARPU (Average Revenue Per User from sessions)
headline["arpu_session_revenue_usd"] = round(
    fls["estimated_revenue_usd"].sum() / len(users), 2
)

# Print headline
for k, v in headline.items():
    print(f"  {k:40s} → {v}")

# --- Dimension cardinalities ---
print("\n" + "=" * 60)
print("DIMENSION CARDINALITIES")
print("=" * 60)

cardinalities = {
    "genres": int(tables["dim_genre"]["genre_id"].nunique()),
    "artists": int(tables["dim_artist"]["artist_id"].nunique()),
    "tracks": int(tables["dim_track"]["track_id"].nunique()),
    "users": int(tables["dim_user"]["user_id"].nunique()),
    "devices": int(tables["dim_device"]["device_id"].nunique()),
    "playlists": int(tables["dim_playlist"]["playlist_id"].nunique()),
    "countries": int(tables["dim_country"]["country_code"].nunique()),
    "plans": int(tables["dim_subscription_plan"]["plan_id"].nunique()),
}
for k, v in cardinalities.items():
    print(f"  {k:20s} → {v:>6,}")

# --- Key distributions ---
print("\n" + "=" * 60)
print("KEY DISTRIBUTIONS")
print("=" * 60)

# Sessions per user
sessions_per_user = fls.groupby("user_id").size()
print("\n  Sessions per user:")
print(f"    min:    {sessions_per_user.min()}")
print(f"    median: {sessions_per_user.median():.0f}")
print(f"    mean:   {sessions_per_user.mean():.1f}")
print(f"    max:    {sessions_per_user.max()}")
print(f"    std:    {sessions_per_user.std():.1f}")

# Revenue per user
rev_per_user = fls.groupby("user_id")["estimated_revenue_usd"].sum()
print("\n  Total session revenue per user:")
print(f"    min:    ${rev_per_user.min():.2f}")
print(f"    median: ${rev_per_user.median():.2f}")
print(f"    mean:   ${rev_per_user.mean():.2f}")
print(f"    max:    ${rev_per_user.max():.2f}")

# Listen duration distribution
print("\n  Listen duration (seconds):")
print(f"    min:    {fls['listen_seconds'].min()}")
print(f"    median: {fls['listen_seconds'].median():.0f}")
print(f"    mean:   {fls['listen_seconds'].mean():.1f}")
print(f"    max:    {fls['listen_seconds'].max()}")
print(f"    p25:    {fls['listen_seconds'].quantile(0.25):.0f}")
print(f"    p75:    {fls['listen_seconds'].quantile(0.75):.0f}")

# Sessions by tier
print("\n  Sessions by subscription tier:")
tier_sessions = fls["subscription_tier"].value_counts()
for tier, count in tier_sessions.items():
    pct = count / len(fls) * 100
    print(f"    {tier:15s} → {count:>8,} ({pct:.1f}%)")

# Sessions by country
print("\n  Sessions by country (top 10):")
country_sessions = fls["country_code"].value_counts()
for country, count in country_sessions.items():
    pct = count / len(fls) * 100
    print(f"    {country:5s} → {count:>8,} ({pct:.1f}%)")

# Genre distribution in sessions
print("\n  Sessions by genre:")
genre_map = tables["dim_genre"].set_index("genre_id")["genre_name"]
genre_sessions = fls["genre_id"].map(genre_map).value_counts()
for genre, count in genre_sessions.items():
    pct = count / len(fls) * 100
    print(f"    {genre:20s} → {count:>8,} ({pct:.1f}%)")

# --- Monthly trends quick look ---
print("\n" + "=" * 60)
print("MONTHLY TRENDS (quick look)")
print("=" * 60)

fls["year_month"] = fls["listen_start_ts"].dt.to_period("M")
monthly = fls.groupby("year_month").agg(
    sessions=("session_id", "count"),
    revenue=("estimated_revenue_usd", "sum"),
    avg_duration=("listen_seconds", "mean"),
    skip_rate=("skipped", "mean"),
    unique_users=("user_id", "nunique"),
).reset_index()
monthly["year_month"] = monthly["year_month"].astype(str)

print("\n  Year-Month   Sessions   Revenue($)  Avg_Dur(s)  Skip%  Users")
print("  " + "-" * 70)
for _, row in monthly.iterrows():
    print(f"  {row['year_month']:10s}  {row['sessions']:>8,}  {row['revenue']:>10,.2f}  "
          f"{row['avg_duration']:>10.1f}  {row['skip_rate']*100:>5.1f}  {row['unique_users']:>5}")

# --- Save outputs ---
print("\n" + "=" * 60)
print("SAVING OUTPUTS")
print("=" * 60)

# Save headline numbers
with open(OUTPUT_DIR / "headline_numbers.json", "w") as f:
    json.dump(headline, f, indent=2, default=str)
print(f"  ✓ headline_numbers.json")

# Save monthly trends
monthly.to_csv(OUTPUT_DIR / "monthly_trends.csv", index=False)
print(f"  ✓ monthly_trends.csv")

# Save null report
with open(OUTPUT_DIR / "null_report.json", "w") as f:
    json.dump(null_report, f, indent=2)
print(f"  ✓ null_report.json")

# Save shape summary
with open(OUTPUT_DIR / "table_shapes.json", "w") as f:
    json.dump(shape_summary, f, indent=2)
print(f"  ✓ table_shapes.json")

# Save tier/country/genre distributions
distributions = {
    "tier_sessions": {k: int(v) for k, v in fls["subscription_tier"].value_counts().items()},
    "country_sessions": {k: int(v) for k, v in fls["country_code"].value_counts().items()},
    "genre_sessions": {k: int(v) for k, v in fls["genre_id"].map(genre_map).value_counts().items()},
    "event_types": {k: int(v) for k, v in event_type_dist.items()},
    "user_tiers": {k: int(v) for k, v in tier_dist.items()},
}
with open(OUTPUT_DIR / "distributions.json", "w") as f:
    json.dump(distributions, f, indent=2)
print(f"  ✓ distributions.json")

print("\n✅ Data exploration complete!")
