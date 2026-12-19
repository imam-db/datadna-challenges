"""
06 - Filter cubes for the dashboard (ADR 0005, spec docs/specs/2026-05-filters.md)
==================================================================================
Counts and sums keyed by user segment (home country, current tier, fraud flag) and,
per cube, month, hour, weekday, genre, device, age group or signup quarter.
The dashboard adds up the cells its filters select and derives rates from the sums.

No user IDs and no per-user rows leave this script. Run after 04 (it reads
analysis/outputs/ltv_per_user.csv). Writes analysis/outputs/cubes.json and checks
its totals against the other outputs.
"""

import json
from pathlib import Path

import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parent.parent.parent
DATA_DIR = ROOT / "data"
OUTPUT_DIR = ROOT / "analysis" / "outputs"

fls = pd.read_csv(DATA_DIR / "fact_listening_session.csv", parse_dates=["listen_start_ts"])
fse = pd.read_csv(DATA_DIR / "fact_subscription_event.csv", parse_dates=["event_ts"])
users = pd.read_csv(DATA_DIR / "dim_user.csv")
genres = pd.read_csv(DATA_DIR / "dim_genre.csv")
devices = pd.read_csv(DATA_DIR / "dim_device.csv")
ltv = pd.read_csv(OUTPUT_DIR / "ltv_per_user.csv")

# --- Segments: every user is in exactly one ---
seg = users[["user_id", "country_code", "subscription_tier", "is_fraud_cluster"]].rename(
    columns={"country_code": "c", "subscription_tier": "t", "is_fraud_cluster": "f"}
)
seg["f"] = seg["f"].astype(bool).astype(int)
SEG = ["c", "t", "f"]

fls = fls.merge(seg, on="user_id", how="left")
fls["month"] = fls["listen_start_ts"].dt.to_period("M").astype(str)
fls["hour"] = fls["listen_start_ts"].dt.hour
fls["skips"] = fls["skipped"].astype(bool).astype(int)
fls["disc"] = fls["new_artist_discovered"].astype(bool).astype(int)
fls = fls.merge(genres, on="genre_id", how="left").merge(devices[["device_id", "device_type"]], on="device_id", how="left")


def cube(df, keys, **aggs):
    out = df.groupby(SEG + keys, observed=True).agg(**aggs).reset_index()
    return out


def r(x, nd=4):
    return round(float(x), nd)


def records(df, round_cols=()):
    df = df.copy()
    for col in round_cols:
        df[col] = df[col].round(4)
    rows = df.to_dict(orient="records")
    for row in rows:
        for k, v in row.items():
            if isinstance(v, (np.integer,)):
                row[k] = int(v)
            elif isinstance(v, (np.floating,)):
                row[k] = float(v)
    return rows


SESSION_SUMS = dict(
    sessions=("session_id", "count"),
    seconds=("listen_seconds", "sum"),
    skips=("skips", "sum"),
    disc=("disc", "sum"),
    revenue=("estimated_revenue_usd", "sum"),
)

cubes = {}
cubes["sessions_month"] = records(cube(fls, ["month"], **SESSION_SUMS), ["revenue"])
cubes["sessions_tier"] = records(
    cube(fls.rename(columns={"subscription_tier": "st"}), ["st"],
         sessions=("session_id", "count"), seconds=("listen_seconds", "sum"), skips=("skips", "sum"),
         disc=("disc", "sum"), revenue=("estimated_revenue_usd", "sum"), listeners=("user_id", "nunique")),
    ["revenue"],
)
cubes["sessions_hour"] = records(cube(fls, ["hour"], sessions=("session_id", "count"), seconds=("listen_seconds", "sum"), skips=("skips", "sum")))
cubes["sessions_weekday"] = records(
    cube(fls.rename(columns={"session_weekday": "wd"}), ["wd"], sessions=("session_id", "count"), seconds=("listen_seconds", "sum"), skips=("skips", "sum"))
)
cubes["sessions_genre"] = records(
    cube(fls.rename(columns={"genre_name": "g"}), ["g"], plays=("session_id", "count"), seconds=("listen_seconds", "sum"), skips=("skips", "sum"),
         disc=("disc", "sum"), revenue=("estimated_revenue_usd", "sum"), listeners=("user_id", "nunique")),
    ["revenue"],
)
cubes["sessions_device"] = records(cube(fls.rename(columns={"device_type": "d"}), ["d"], sessions=("session_id", "count")))

# --- MRR changes by month and event type ---
fse = fse.merge(seg, on="user_id", how="left")
fse["month"] = fse["event_ts"].dt.to_period("M").astype(str)
mrr = fse.pivot_table(index=SEG + ["month"], columns="event_type", values="mrr_change_usd", aggfunc="sum", fill_value=0).reset_index()
for col in ["signup", "upgrade", "downgrade", "churn", "retention"]:
    if col not in mrr.columns:
        mrr[col] = 0.0
churn_n = fse[fse["event_type"] == "churn"].groupby(SEG + ["month"]).size().rename("churns").reset_index()
mrr = mrr.merge(churn_n, on=SEG + ["month"], how="left").fillna({"churns": 0})
mrr["churns"] = mrr["churns"].astype(int)
mrr = mrr[SEG + ["month", "signup", "upgrade", "downgrade", "churn", "retention", "churns"]]
mrr.columns.name = None
cubes["mrr_month"] = records(mrr, ["signup", "upgrade", "downgrade", "churn", "retention"])

# --- MRR level at each month end: each user's mrr_after from their last event so far ---
# (The running sum of mrr_change ends $5 above this, a gap in the source data.)
months = pd.period_range(fse["event_ts"].min().to_period("M"), fls["listen_start_ts"].max().to_period("M"), freq="M").astype(str)
last = fse.sort_values(["event_ts", "event_id"]).groupby(["user_id", "month"])["mrr_after_usd"].last().unstack()
last = last.reindex(columns=months).ffill(axis=1).fillna(0)
level = last.stack().rename("mrr").reset_index().rename(columns={"level_1": "month"})
level.columns = ["user_id", "month", "mrr"]
level = level.merge(seg, on="user_id")
paying = level.assign(paying=(level["mrr"] > 0).astype(int))
mrr_level = paying.groupby(SEG + ["month"]).agg(mrr=("mrr", "sum"), paying=("paying", "sum")).reset_index()
mrr_level = mrr_level[mrr_level["mrr"] > 0]
cubes["mrr_level"] = records(mrr_level, ["mrr"])

# --- Users by age group: counts and sums for LTV, tier mix, fraud rates ---
u = ltv.merge(seg[["user_id"] + SEG], on="user_id", how="left")
listened = fls.groupby("user_id").size().rename("user_sessions")
u = u.merge(listened, on="user_id", how="left").fillna({"user_sessions": 0})
u["listener"] = (u["user_sessions"] > 0).astype(int)
users_cube = u.groupby(SEG + ["age_group"], observed=True).agg(
    users=("user_id", "count"),
    listeners=("listener", "sum"),
    tenure=("tenure_months", "sum"),
    session_rev=("session_revenue", "sum"),
    sub_rev=("subscription_revenue", "sum"),
).reset_index().rename(columns={"age_group": "age"})
cubes["users"] = records(users_cube, ["tenure", "session_rev", "sub_rev"])

# --- Cohorts by signup quarter (same rules as 04_user_segmentation.py) ---
max_date = fls["listen_start_ts"].max()
signups = fse[fse["event_type"] == "signup"].sort_values("event_ts").groupby("user_id").first().reset_index()
first_churn = fse[fse["event_type"] == "churn"].sort_values("event_ts").groupby("user_id")["event_ts"].first().rename("churn_date")
co = signups[["user_id", "event_ts"] + SEG].rename(columns={"event_ts": "signup_date"}).merge(first_churn, on="user_id", how="left")
co["q"] = co["signup_date"].dt.to_period("Q").astype(str)
agg = {"size": ("user_id", "count")}
for m in [30, 90, 180, 365, 730]:
    has_time = (max_date - co["signup_date"]).dt.days >= m
    active = co["churn_date"].isna() | ((co["churn_date"] - co["signup_date"]).dt.days >= m)
    co[f"e{m}"] = has_time.astype(int)
    co[f"k{m}"] = (active & has_time).astype(int)
    agg[f"e{m}"] = (f"e{m}", "sum")
    agg[f"k{m}"] = (f"k{m}", "sum")
cubes["cohorts"] = records(co.groupby(SEG + ["q"]).agg(**agg).reset_index())

cubes["_meta"] = {"data_end": str(max_date.date()), "segment": "c = home country, t = current tier, f = fraud flag (1 = flagged)"}

# --- Checks against the other outputs ---
def total(name, col):
    return sum(row[col] for row in cubes[name])

head = json.load(open(OUTPUT_DIR / "headline_numbers.json"))
checks = [
    ("sessions", total("sessions_month", "sessions"), head["total_sessions"]),
    ("session revenue", r(total("sessions_month", "revenue"), 2), head["total_session_revenue_usd"]),
    ("users", total("users", "users"), head["total_users"]),
    ("MRR, all changes", r(sum(row[k] for row in cubes["mrr_month"] for k in ["signup", "upgrade", "downgrade", "churn", "retention"]), 2), head["net_mrr_change_usd"]),
    ("churn events", total("mrr_month", "churns"), head["total_churn_events"]),
    ("current MRR", r(sum(x["mrr"] for x in cubes["mrr_level"] if x["month"] == months[-1]), 2), head["latest_total_mrr_usd"]),
]
hourly = pd.read_csv(OUTPUT_DIR / "hourly_patterns.csv")
checks.append(("hour 3 sessions", sum(x["sessions"] for x in cubes["sessions_hour"] if x["hour"] == 3), int(hourly.loc[hourly["hour"] == 3, "sessions"].iloc[0])))
rbt = pd.read_csv(OUTPUT_DIR / "revenue_by_tier.csv").set_index("subscription_tier")
for tier in ["Free", "Premium", "Family"]:
    checks.append((f"{tier} listeners", sum(x["listeners"] for x in cubes["sessions_tier"] if x["st"] == tier), int(rbt.loc[tier, "unique_users"])))
failed = [c for c in checks if abs(float(c[1]) - float(c[2])) > 0.011]
for name, got, want in checks:
    print(f"  {'OK ' if (name, got, want) not in failed else 'BAD'} {name}: {got} (outputs: {want})")
if failed:
    raise SystemExit("cube totals do not match the other outputs")

with open(OUTPUT_DIR / "cubes.json", "w") as fh:
    json.dump(cubes, fh, separators=(",", ":"))
print(f"  cubes.json: {', '.join(f'{k} {len(v)}' for k, v in cubes.items() if k != '_meta')}")
