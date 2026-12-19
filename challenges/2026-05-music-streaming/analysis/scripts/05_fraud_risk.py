"""
05 - Fraud, Risk & Data Quality Analysis
==========================================
Tujuan:
- Behavioral differences: fraud vs non-fraud users
- Fraud concentration patterns (time, country, device)
- Revenue impact of fraud
- Data quality flags & anomalies
"""

import pandas as pd
import numpy as np
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
DATA_DIR = ROOT / "data"
OUTPUT_DIR = ROOT / "analysis" / "outputs"
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

# --- Load ---
fls = pd.read_csv(DATA_DIR / "fact_listening_session.csv")
fse = pd.read_csv(DATA_DIR / "fact_subscription_event.csv")
users = pd.read_csv(DATA_DIR / "dim_user.csv")
devices = pd.read_csv(DATA_DIR / "dim_device.csv")
countries = pd.read_csv(DATA_DIR / "dim_country.csv")

fls["listen_start_ts"] = pd.to_datetime(fls["listen_start_ts"])
fls["hour"] = fls["listen_start_ts"].dt.hour
fls["year_month"] = fls["listen_start_ts"].dt.to_period("M").astype(str)
fse["event_ts"] = pd.to_datetime(fse["event_ts"])

# Merge fraud flag into sessions
fls_f = fls.merge(users[["user_id", "is_fraud_cluster", "age", "country_code", "subscription_tier"]],
                   on="user_id", how="left", suffixes=("", "_u"))
fls_f = fls_f.merge(devices[["device_id", "device_type"]], on="device_id", how="left")

print("=" * 60)
print("05 - FRAUD, RISK & DATA QUALITY ANALYSIS")
print("=" * 60)

# ============================================================
# 1. FRAUD POPULATION OVERVIEW
# ============================================================
print("\n" + "=" * 60)
print("1. FRAUD POPULATION OVERVIEW")
print("=" * 60)

total_users = len(users)
fraud_users = users["is_fraud_cluster"].sum()
print(f"\n  Total users:         {total_users:>6}")
print(f"  Fraud-flagged:       {fraud_users:>6} ({fraud_users/total_users*100:.1f}%)")
print(f"  Non-fraud:           {total_users - fraud_users:>6} ({(total_users - fraud_users)/total_users*100:.1f}%)")

# Fraud by tier
print("\n  Fraud distribution by tier:")
fraud_by_tier = users.groupby("subscription_tier").agg(
    total=("user_id", "count"),
    fraud=("is_fraud_cluster", "sum"),
).reset_index()
fraud_by_tier["fraud_rate"] = (fraud_by_tier["fraud"] / fraud_by_tier["total"] * 100).round(1)
print(fraud_by_tier.to_string(index=False))

# Fraud by country
print("\n  Fraud distribution by country:")
fraud_by_country = users.groupby("country_code").agg(
    total=("user_id", "count"),
    fraud=("is_fraud_cluster", "sum"),
).reset_index()
fraud_by_country["fraud_rate"] = (fraud_by_country["fraud"] / fraud_by_country["total"] * 100).round(1)
country_map = countries.set_index("country_code")["country_name"]
fraud_by_country["country_name"] = fraud_by_country["country_code"].map(country_map)
fraud_by_country = fraud_by_country.sort_values("fraud_rate", ascending=False)
print(fraud_by_country[["country_name", "total", "fraud", "fraud_rate"]].to_string(index=False))

# Fraud by age group
print("\n  Fraud distribution by age group:")
users["age_group"] = pd.cut(users["age"], bins=[0, 18, 25, 35, 45, 55, 100],
                             labels=["<18", "18-25", "26-35", "36-45", "46-55", "55+"])
fraud_by_age = users.groupby("age_group", observed=True).agg(
    total=("user_id", "count"),
    fraud=("is_fraud_cluster", "sum"),
).reset_index()
fraud_by_age["fraud_rate"] = (fraud_by_age["fraud"] / fraud_by_age["total"] * 100).round(1)
print(fraud_by_age.to_string(index=False))

# ============================================================
# 2. BEHAVIORAL COMPARISON: FRAUD vs NON-FRAUD
# ============================================================
print("\n" + "=" * 60)
print("2. BEHAVIORAL COMPARISON: FRAUD vs NON-FRAUD")
print("=" * 60)

behavior = fls_f.groupby("is_fraud_cluster").agg(
    sessions=("session_id", "count"),
    unique_users=("user_id", "nunique"),
    total_hours=("listen_seconds", lambda x: x.sum() / 3600),
    avg_duration=("listen_seconds", "mean"),
    median_duration=("listen_seconds", "median"),
    skip_rate=("skipped", "mean"),
    discovery_rate=("new_artist_discovered", "mean"),
    total_revenue=("estimated_revenue_usd", "sum"),
    avg_revenue=("estimated_revenue_usd", "mean"),
).reset_index()
behavior["sessions_per_user"] = (behavior["sessions"] / behavior["unique_users"]).round(1)
behavior["label"] = behavior["is_fraud_cluster"].map({True: "FRAUD", False: "NON-FRAUD"})

print(behavior[["label", "sessions", "unique_users", "sessions_per_user", "total_hours",
                 "avg_duration", "median_duration", "skip_rate", "discovery_rate",
                 "total_revenue", "avg_revenue"]].to_string(index=False))

# ============================================================
# 3. FRAUD TEMPORAL PATTERNS (HOURLY)
# ============================================================
print("\n" + "=" * 60)
print("3. FRAUD HOURLY ACTIVITY PATTERNS")
print("=" * 60)

hourly_fraud = fls_f.groupby(["hour", "is_fraud_cluster"]).size().unstack(fill_value=0)
hourly_fraud.columns = ["non_fraud", "fraud"]
hourly_fraud["total"] = hourly_fraud["non_fraud"] + hourly_fraud["fraud"]
hourly_fraud["fraud_pct"] = (hourly_fraud["fraud"] / hourly_fraud["total"] * 100).round(1)
hourly_fraud = hourly_fraud.reset_index()

print("\n  Hour  Non-Fraud  Fraud   Total  Fraud%")
print("  " + "-" * 45)
for _, r in hourly_fraud.iterrows():
    marker = "🔴" if r["fraud_pct"] > 75 else ("🟡" if r["fraud_pct"] > 50 else "  ")
    print(f"  {r['hour']:>4}  {r['non_fraud']:>9,}  {r['fraud']:>6,}  {r['total']:>6,}  {r['fraud_pct']:>5.1f}  {marker}")

# ============================================================
# 4. FRAUD DEVICE PATTERNS
# ============================================================
print("\n" + "=" * 60)
print("4. FRAUD DEVICE PATTERNS")
print("=" * 60)

device_fraud = fls_f.groupby(["device_type", "is_fraud_cluster"]).size().unstack(fill_value=0)
device_fraud.columns = ["non_fraud", "fraud"]
device_fraud["total"] = device_fraud["non_fraud"] + device_fraud["fraud"]
device_fraud["fraud_pct"] = (device_fraud["fraud"] / device_fraud["total"] * 100).round(1)
device_fraud = device_fraud.reset_index().sort_values("fraud_pct", ascending=False)

print(device_fraud.to_string(index=False))

# ============================================================
# 5. FRAUD REVENUE IMPACT
# ============================================================
print("\n" + "=" * 60)
print("5. FRAUD REVENUE IMPACT")
print("=" * 60)

total_session_rev = fls_f["estimated_revenue_usd"].sum()
fraud_session_rev = fls_f[fls_f["is_fraud_cluster"]]["estimated_revenue_usd"].sum()
non_fraud_session_rev = fls_f[~fls_f["is_fraud_cluster"]]["estimated_revenue_usd"].sum()

print(f"\n  Total session revenue:      ${total_session_rev:.2f}")
print(f"  From fraud users:           ${fraud_session_rev:.2f} ({fraud_session_rev/total_session_rev*100:.1f}%)")
print(f"  From non-fraud users:       ${non_fraud_session_rev:.2f} ({non_fraud_session_rev/total_session_rev*100:.1f}%)")

# Fraud MRR
fraud_user_ids = set(users[users["is_fraud_cluster"]]["user_id"])
fse_merged = fse.merge(users[["user_id", "is_fraud_cluster"]], on="user_id", how="left")
latest_events = fse_merged.sort_values("event_ts").groupby("user_id").last().reset_index()

fraud_mrr = latest_events[latest_events["is_fraud_cluster"]]["mrr_after_usd"].sum()
non_fraud_mrr = latest_events[~latest_events["is_fraud_cluster"]]["mrr_after_usd"].sum()
total_mrr = fraud_mrr + non_fraud_mrr

print(f"\n  Total current MRR:          ${total_mrr:.2f}")
print(f"  From fraud users:           ${fraud_mrr:.2f} ({fraud_mrr/total_mrr*100:.1f}%)")
print(f"  From non-fraud users:       ${non_fraud_mrr:.2f} ({non_fraud_mrr/total_mrr*100:.1f}%)")

# If all fraud users removed, what % revenue lost
print(f"\n  🚨 Revenue at risk if all fraud removed:")
print(f"     Session revenue loss:    ${fraud_session_rev:.2f} ({fraud_session_rev/total_session_rev*100:.1f}%)")
print(f"     MRR loss:                ${fraud_mrr:.2f}/mo ({fraud_mrr/total_mrr*100:.1f}%)")

# ============================================================
# 6. SUSPICIOUS PATTERN DETECTION (beyond labeled)
# ============================================================
print("\n" + "=" * 60)
print("6. SUSPICIOUS PATTERNS (beyond labeled fraud)")
print("=" * 60)

user_sess = fls_f.groupby("user_id").agg(
    sessions=("session_id", "count"),
    avg_duration=("listen_seconds", "mean"),
    skip_rate=("skipped", "mean"),
    unique_tracks=("track_id", "nunique"),
    unique_devices=("device_id", "nunique"),
    unique_countries=("country_code", "nunique"),
    night_sessions=("hour", lambda x: ((x >= 3) & (x <= 5)).sum()),
    is_fraud=("is_fraud_cluster", "first"),
).reset_index()

# Night session concentration (3-5 AM)
user_sess["night_pct"] = (user_sess["night_sessions"] / user_sess["sessions"] * 100).round(1)

# Flag heuristics
user_sess["red_flag_night_heavy"] = user_sess["night_pct"] > 50
user_sess["red_flag_high_vol_low_skip"] = (user_sess["sessions"] > 500) & (user_sess["skip_rate"] < 0.05)
user_sess["red_flag_single_country_high_vol"] = (user_sess["sessions"] > 300) & (user_sess["unique_countries"] == 1)

print(f"\n  Heuristic flags:")
print(f"    Night-heavy (>50% sessions 3-5 AM):    {user_sess['red_flag_night_heavy'].sum()} users")
print(f"      of which labeled fraud:               {user_sess[user_sess['red_flag_night_heavy']]['is_fraud'].sum()}")
print(f"    High-volume + very low skip (<5%):      {user_sess['red_flag_high_vol_low_skip'].sum()} users")
print(f"      of which labeled fraud:               {user_sess[user_sess['red_flag_high_vol_low_skip']]['is_fraud'].sum()}")
print(f"    High-volume single-country:             {user_sess['red_flag_single_country_high_vol'].sum()} users")
print(f"      of which labeled fraud:               {user_sess[user_sess['red_flag_single_country_high_vol']]['is_fraud'].sum()}")

# Night pattern by fraud
print(f"\n  Night session concentration (3-5 AM):")
night_comp = user_sess.groupby("is_fraud").agg(
    avg_night_pct=("night_pct", "mean"),
    median_night_pct=("night_pct", "median"),
    max_night_pct=("night_pct", "max"),
).reset_index()
print(night_comp.to_string(index=False))

# ============================================================
# 7. DATA QUALITY FLAGS
# ============================================================
print("\n" + "=" * 60)
print("7. DATA QUALITY FLAGS")
print("=" * 60)

# Check tier mismatch: session tier vs user's current tier
tier_mismatch = fls.merge(users[["user_id", "subscription_tier"]].rename(
    columns={"subscription_tier": "current_tier"}), on="user_id")
tier_mismatch["mismatch"] = tier_mismatch["subscription_tier"] != tier_mismatch["current_tier"]
print(f"\n  Sessions with tier different from user's current tier: {tier_mismatch['mismatch'].sum():,} ({tier_mismatch['mismatch'].mean()*100:.1f}%)")
print(f"    (This is expected — sessions capture tier at time of play)")

# Country roaming
country_mismatch = fls.merge(users[["user_id", "country_code"]].rename(
    columns={"country_code": "home_country"}), on="user_id")
country_mismatch["roaming"] = country_mismatch["country_code"] != country_mismatch["home_country"]
print(f"\n  Sessions outside user's home country (roaming): {country_mismatch['roaming'].sum():,} ({country_mismatch['roaming'].mean()*100:.1f}%)")

# Revenue formula validation
# Free: (listen_seconds / 60) * 0.003
# Paid: 0.004 per qualifying play (>= 30s)
free_sessions = fls[fls["subscription_tier"] == "Free"].copy()
free_sessions["expected_rev"] = (free_sessions["listen_seconds"] / 60) * 0.003
free_sessions["rev_diff"] = (free_sessions["estimated_revenue_usd"] - free_sessions["expected_rev"]).abs()
print(f"\n  Free tier revenue formula validation:")
print(f"    Sessions: {len(free_sessions):,}")
print(f"    Max diff from expected: ${free_sessions['rev_diff'].max():.6f}")
print(f"    Mean diff:              ${free_sessions['rev_diff'].mean():.6f}")

paid_sessions = fls[fls["subscription_tier"].isin(["Premium", "Family"])].copy()
paid_sessions["expected_rev"] = paid_sessions["listen_seconds"].apply(lambda x: 0.004 if x >= 30 else 0)
paid_sessions["rev_diff"] = (paid_sessions["estimated_revenue_usd"] - paid_sessions["expected_rev"]).abs()
print(f"\n  Paid tier revenue formula validation:")
print(f"    Sessions: {len(paid_sessions):,}")
print(f"    Max diff from expected: ${paid_sessions['rev_diff'].max():.6f}")
print(f"    Mean diff:              ${paid_sessions['rev_diff'].mean():.6f}")
print(f"    Sessions below 30s with non-zero revenue: {((paid_sessions['listen_seconds'] < 30) & (paid_sessions['estimated_revenue_usd'] > 0)).sum()}")

# Dim integrity
print(f"\n  Referential integrity:")
print(f"    Orphan user_id in fls:    {(~fls['user_id'].isin(users['user_id'])).sum()}")
print(f"    Orphan track_id in fls:   {(~fls['track_id'].isin(pd.read_csv(DATA_DIR / 'dim_track.csv')['track_id'])).sum()}")
print(f"    Orphan playlist_id in fls: {(~fls['playlist_id'].isin(pd.read_csv(DATA_DIR / 'dim_playlist.csv')['playlist_id'])).sum()}")
print(f"    Orphan device_id in fls:  {(~fls['device_id'].isin(devices['device_id'])).sum()}")

# ============================================================
# SAVE OUTPUTS
# ============================================================
print("\n" + "=" * 60)
print("SAVING OUTPUTS")
print("=" * 60)

fraud_by_tier.to_csv(OUTPUT_DIR / "fraud_by_tier.csv", index=False)
fraud_by_country.to_csv(OUTPUT_DIR / "fraud_by_country.csv", index=False)
fraud_by_age.to_csv(OUTPUT_DIR / "fraud_by_age.csv", index=False)
print("  ✓ fraud_by_tier/country/age.csv")

behavior.to_csv(OUTPUT_DIR / "fraud_behavior_comparison.csv", index=False)
print("  ✓ fraud_behavior_comparison.csv")

hourly_fraud.to_csv(OUTPUT_DIR / "hourly_fraud.csv", index=False)
print("  ✓ hourly_fraud.csv")

device_fraud.to_csv(OUTPUT_DIR / "device_fraud.csv", index=False)
print("  ✓ device_fraud.csv")

user_sess.to_csv(OUTPUT_DIR / "user_suspicious_flags.csv", index=False)
print("  ✓ user_suspicious_flags.csv")

fraud_impact = {
    "total_users": int(total_users),
    "fraud_users": int(fraud_users),
    "fraud_rate_pct": round(fraud_users/total_users*100, 1),
    "total_session_revenue": round(total_session_rev, 2),
    "fraud_session_revenue": round(fraud_session_rev, 2),
    "fraud_session_revenue_pct": round(fraud_session_rev/total_session_rev*100, 1),
    "total_current_mrr": round(total_mrr, 2),
    "fraud_current_mrr": round(fraud_mrr, 2),
    "fraud_mrr_pct": round(fraud_mrr/total_mrr*100, 1),
}
with open(OUTPUT_DIR / "fraud_impact.json", "w") as f:
    json.dump(fraud_impact, f, indent=2)
print("  ✓ fraud_impact.json")

print("\n✅ Fraud, Risk & Data Quality analysis complete!")
