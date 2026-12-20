"""
07 - Where the December upgrade spikes come from
================================================
findings.md asked whether the December upgrade peaks come from renewals or from campaigns.
This script splits upgrades by month into three kinds and checks the other explanations:

- batch: events stamped 2024-12-31 00:00, the last day of the data, all "reconciliation";
- reconciliation: other events with trigger_context "reconciliation";
- user-driven: every other trigger (organic, ads, promos, referrals, content launches, ...).

Writes analysis/outputs/december_upgrades.json (totals only, no user rows).
Honours EXCLUDE_FRAUD=1 through scope.py like the other scripts.
"""

import json

import pandas as pd

from scope import DATA_DIR, OUTPUT_DIR, read_csv

fse = read_csv(DATA_DIR / "fact_subscription_event.csv", parse_dates=["event_ts"])
users = read_csv(DATA_DIR / "dim_user.csv")
fls = read_csv(DATA_DIR / "fact_listening_session.csv", parse_dates=["listen_start_ts"])

LAST_DAY = fls["listen_start_ts"].max().normalize()
AD_TRIGGERS = ["price_promo", "social_ad", "paid_search", "podcast_ad", "content_launch"]


def kind(df):
    k = pd.Series("user-driven", index=df.index)
    k[df["trigger_context"] == "reconciliation"] = "reconciliation"
    k[df["event_ts"].dt.normalize() == LAST_DAY] = "batch"
    return k


fse["kind"] = kind(fse)
fse["year"] = fse["event_ts"].dt.year
fse["month"] = fse["event_ts"].dt.month
up = fse[fse["event_type"] == "upgrade"]

print("=" * 60)
print("Upgrades by month and kind")
print("=" * 60)
table = up.groupby(["year", "month", "kind"]).size().unstack(fill_value=0)
print(table.loc[table.index.get_level_values(0) >= 2022].to_string())

# --- The last-day batch ---
batch = fse[fse["kind"] == "batch"]
batch_up = batch[batch["event_type"] == "upgrade"]
batch_down = batch[batch["event_type"] == "downgrade"]
times = batch["event_ts"].dt.strftime("%H:%M").value_counts()
batch_users = batch[["user_id", "to_tier"]].drop_duplicates("user_id", keep="last").merge(
    users[["user_id", "subscription_tier"]], on="user_id", how="left"
)
matches_user_table = float((batch_users["to_tier"] == batch_users["subscription_tier"]).mean())

# Did the users moved up already listen on a paid tier? Their last session before the batch.
before = fls[fls["user_id"].isin(batch_up["user_id"]) & (fls["listen_start_ts"] < LAST_DAY)]
last_session_tier = before.sort_values("listen_start_ts").groupby("user_id")["subscription_tier"].last()
still_free = int((last_session_tier == "Free").sum())

# --- Each year's December against the year's other months ---
years = []
for y in sorted(up["year"].unique()):
    if y < 2022:  # 2021 starts in January with almost no paying users
        continue
    yr = up[up["year"] == y]
    by_month = yr.groupby("month").size().reindex(range(1, 13), fill_value=0)
    user_driven = yr[yr["kind"] == "user-driven"].groupby("month").size().reindex(range(1, 13), fill_value=0)
    ads = yr[yr["trigger_context"].isin(AD_TRIGGERS)].groupby("month").size().reindex(range(1, 13), fill_value=0)
    mrr = yr.groupby("month")["mrr_change_usd"].sum().reindex(range(1, 13), fill_value=0)
    years.append({
        "year": int(y),
        "december_upgrades": int(by_month[12]),
        "other_months_mean": round(float(by_month.drop(12).mean()), 1),
        "december_user_driven": int(user_driven[12]),
        "user_driven_other_months_mean": round(float(user_driven.drop(12).mean()), 1),
        "december_ad_or_promo": int(ads[12]),
        "ad_or_promo_other_months_mean": round(float(ads.drop(12).mean()), 1),
        "december_upgrade_mrr": round(float(mrr[12]), 2),
        "top_upgrade_mrr_month": int(mrr.idxmax()),
        "december_batch": int((yr["kind"] == "batch").sum()),
    })

ret = fse[fse["event_type"] == "retention"]
ret_by_month = ret.groupby("month").size().reindex(range(1, 13), fill_value=0)

summary = {
    "last_day": str(LAST_DAY.date()),
    "batch": {
        "events": int(len(batch)),
        "upgrades": int(len(batch_up)),
        "downgrades": int(len(batch_down)),
        "reconciliation_share": round(float((batch["trigger_context"] == "reconciliation").mean()), 3),
        "time": times.index[0] if len(times) else None,
        "time_share": round(float(times.iloc[0] / len(batch)), 3) if len(times) else None,
        "upgrade_mrr": round(float(batch_up["mrr_change_usd"].sum()), 2),
        "downgrade_mrr": round(float(batch_down["mrr_change_usd"].sum()), 2),
        "net_mrr": round(float(batch["mrr_change_usd"].sum()), 2),
        "to_tier_matches_user_table": round(matches_user_table, 3),
        "upgraded_users_last_session_free": still_free,
        "upgraded_users_with_sessions": int(len(last_session_tier)),
    },
    "years": years,
    "retention_events_december": int(ret_by_month[12]),
    "retention_events_other_months_mean": round(float(ret_by_month.drop(12).mean()), 1),
    "previous_year_ends": {
        str(y): int(((fse["event_ts"].dt.normalize() == pd.Timestamp(f"{y}-12-31")) & fse["event_type"].isin(["upgrade", "downgrade"])).sum())
        for y in range(int(fse["year"].min()), int(LAST_DAY.year))
    },
}

print("\nLast-day batch:", json.dumps(summary["batch"], indent=2))
for y in years:
    print(y)
print("Retention (renewal) events, December vs other months:", summary["retention_events_december"], summary["retention_events_other_months_mean"])
print("Tier changes on 31 December of earlier years:", summary["previous_year_ends"])

with open(OUTPUT_DIR / "december_upgrades.json", "w") as fh:
    json.dump(summary, fh, indent=2)
print("  wrote december_upgrades.json")
