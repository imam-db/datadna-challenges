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
# Paid cancellations, those followed by an upgrade, and the MRR of the rest (09_cancellation_cost.py).
pc_ev = fse[(fse["event_type"] == "churn") & (fse["from_tier"] != "Free")].sort_values("event_ts")
up_ev = fse.loc[fse["event_type"] == "upgrade", ["user_id", "event_ts"]].rename(columns={"event_ts": "back_ts"}).sort_values("back_ts")
pc_ev = pd.merge_asof(pc_ev, up_ev, left_on="event_ts", right_on="back_ts", by="user_id", direction="forward", allow_exact_matches=False)
pc_ev["back"] = pc_ev["back_ts"].notna().astype(int)
pc_ev["not_back"] = np.where(pc_ev["back"] == 0, pc_ev["mrr_change_usd"], 0.0)
pc_n = pc_ev.groupby(SEG + ["month"]).agg(pcs=("event_id", "count"), back=("back", "sum"), not_back=("not_back", "sum")).reset_index()
mrr = mrr.merge(pc_n, on=SEG + ["month"], how="left").fillna({"pcs": 0, "back": 0, "not_back": 0.0})
mrr[["pcs", "back"]] = mrr[["pcs", "back"]].astype(int)
mrr = mrr[SEG + ["month", "signup", "upgrade", "downgrade", "churn", "retention", "churns", "pcs", "back", "not_back"]]
mrr.columns.name = None
cubes["mrr_month"] = records(mrr, ["signup", "upgrade", "downgrade", "churn", "retention", "not_back"])

# --- Upgrades by month and kind (07_december_upgrades.py): the last-day reconciliation batch,
# other reconciliation, and user-driven triggers ---
LAST_DAY = fls["listen_start_ts"].max().normalize()
upg = fse[fse["event_type"] == "upgrade"].copy()
upg["k"] = "user"
upg.loc[upg["trigger_context"] == "reconciliation", "k"] = "recon"
upg.loc[upg["event_ts"].dt.normalize() == LAST_DAY, "k"] = "batch"
cubes["upgrades_month"] = records(
    upg.groupby(SEG + ["month", "k"]).agg(events=("event_id", "size"), mrr=("mrr_change_usd", "sum")).reset_index(), ["mrr"]
)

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

# --- User-history cubes: Free-to-paid conversion, early-engagement churn, pre-churn listening,
# tier migration (same rules as 04_user_segmentation.py and 01_revenue_subscription.py) ---
# Thresholds and quartiles belong to the population a view shows: all users, or users without the
# fraud flag (EXCLUDE_FRAUD=1 runs). Each user carries both bucket keys (h/hg, e/eg; -1 = not in
# that population), so a country or tier filter only adds up users and never moves a threshold.
GEN = seg["f"] == 0
churned_ids = set(fse.loc[fse["event_type"] == "churn", "user_id"])
upgraded_ids = set(fse.loc[fse["event_type"] == "upgrade", "user_id"])

# Free-to-paid: users whose current tier is Free and who listened; heavy = top quarter by sessions.
free_ids = set(users.loc[users["subscription_tier"] == "Free", "user_id"])
fs = fls[fls["user_id"].isin(free_ids)].groupby("user_id").size().rename("n").reset_index().merge(seg, on="user_id")
fs["up"] = fs["user_id"].isin(upgraded_ids).astype(int)
thr_all = fs["n"].quantile(0.75)
thr_gen = fs.loc[fs["f"] == 0, "n"].quantile(0.75)
fs["h"] = (fs["n"] >= thr_all).astype(int)
fs["hg"] = np.where(fs["f"] == 0, (fs["n"] >= thr_gen).astype(int), -1)
cubes["free_conv"] = records(fs.groupby(SEG + ["h", "hg"]).agg(users=("user_id", "count"), upgraded=("up", "sum")).reset_index())

# Free months (10_free_upgrades.py): users who signed up on Free, each 30-day block after the first
# until their first upgrade, by sessions in the previous block; upgrades split user-driven / reconciliation.
fsig = fse.loc[(fse["event_type"] == "signup") & (fse["to_tier"] == "Free"), ["user_id", "event_ts"]].set_index("user_id")["event_ts"]
fup = fse[(fse["event_type"] == "upgrade") & fse["user_id"].isin(fsig.index)].sort_values("event_ts").groupby("user_id").first()
fm_stop = fup["event_ts"].reindex(fsig.index).fillna(max_date)
fx = fls.loc[fls["user_id"].isin(fsig.index), ["user_id", "listen_start_ts"]].copy()
fx["signup"] = fx["user_id"].map(fsig)
fx = fx[(fx["listen_start_ts"] >= fx["signup"]) & (fx["listen_start_ts"] < fx["user_id"].map(fm_stop))]
fx_n = fx.assign(m=(fx["listen_start_ts"] - fx["signup"]).dt.days // 30 + 1).groupby(["user_id", "m"]).size()
fm_rows = []
for uid, sd in fsig.items():
    last = int((fm_stop[uid] - sd).days // 30)
    upped = uid in fup.index
    for m in range(1, last + 1):
        up = m == last and upped
        fm_rows.append((uid, int(fx_n.get((uid, m), 0)), int(up), int(up and fup.at[uid, "trigger_context"] == "reconciliation")))
fm = pd.DataFrame(fm_rows, columns=["user_id", "s", "up", "rec"]).merge(seg, on="user_id")
fm["b"] = pd.cut(fm["s"], [-1, 0, 2, 5, 15, 10**9], labels=["0", "1-2", "3-5", "6-15", "16+"]).astype(str)
cubes["free_months"] = records(fm.groupby(SEG + ["b"]).agg(months=("up", "size"), ups=("up", "sum"), recon=("rec", "sum")).reset_index())

# Free stretches for the upgrade lever (10_free_upgrades.py): from an event that sets Free to the next
# that sets a paid tier; per 30-day block after the first, upgraded or not, by sessions in the block
# before (heavy = 6+). "k" = first (began at signup) or later. "now" = users on Free now, by their
# current stretch and sessions in the last 30 days.
lev = fse.loc[fse["to_tier"].notna(), ["user_id", "event_ts", "event_type", "to_tier"]].sort_values(["user_id", "event_ts"])
lst = []
for uid, g in lev.groupby("user_id", sort=False):
    start = first = None
    for t, et, tier in zip(g["event_ts"], g["event_type"], g["to_tier"]):
        if tier == "Free" and start is None:
            start, first = t, et == "signup"
        elif tier != "Free" and start is not None:
            lst.append((uid, start, t, 1, first))
            start = None
    if start is not None:
        lst.append((uid, start, max_date, 0, first))
lst = pd.DataFrame(lst, columns=["user_id", "start", "end", "up", "first"])
lx = fls[["user_id", "listen_start_ts"]].merge(lst.reset_index(), on="user_id")
lx = lx[(lx["listen_start_ts"] >= lx["start"]) & (lx["listen_start_ts"] < lx["end"])]
lx_n = lx.assign(m=(lx["listen_start_ts"] - lx["start"]).dt.days // 30).groupby(["index", "m"]).size()
lrows = []
for i, sr in lst.iterrows():
    last = int((sr["end"] - sr["start"]).days // 30)
    for m in range(1, last + 1):
        lrows.append((sr["user_id"], "first" if sr["first"] else "later", int(int(lx_n.get((i, m - 1), 0)) > 5), int(m == last and sr["up"] == 1), 0))
open_first = lst[lst["up"] == 0].set_index("user_id")["first"]
recent_n = fls[fls["listen_start_ts"] > max_date - pd.Timedelta(days=30)].groupby("user_id").size()
for uid in users.loc[users["subscription_tier"] == "Free", "user_id"]:
    lrows.append((uid, "first" if bool(open_first.get(uid, False)) else "later", int(recent_n.get(uid, 0) > 5), 0, 1))
lv = pd.DataFrame(lrows, columns=["user_id", "k", "hv", "up", "now"]).merge(seg, on="user_id")
lv["months"] = 1 - lv["now"]
cubes["free_lever"] = records(lv.groupby(SEG + ["k", "hv"]).agg(months=("months", "sum"), ups=("up", "sum"), now=("now", "sum")).reset_index())

# Early engagement: sessions in the first 90 days after signup, in quartiles, and later churn.
signup_ev = fse.loc[fse["event_type"] == "signup", ["user_id", "event_ts"]].rename(columns={"event_ts": "signup_date"})
x = fls[["user_id", "session_id", "listen_start_ts", "listen_seconds"]].merge(signup_ev, on="user_id", how="left")
x["d"] = (x["listen_start_ts"] - x["signup_date"]).dt.days
x = x[(x["d"] >= 0) & (x["d"] < 90)]
e90 = x.groupby("user_id").agg(s=("session_id", "count"), sec=("listen_seconds", "sum")).reset_index().merge(seg, on="user_id")
e90["ch"] = e90["user_id"].isin(churned_ids).astype(int)
# What the churn events were (08_early_listeners.py): a paid cancellation, an upgrade after the
# last one, paying now, and no session in the last 90 days of data.
paid_churn = fse[(fse["event_type"] == "churn") & (fse["from_tier"] != "Free")]
last_pc = paid_churn.groupby("user_id")["event_ts"].last()
re_up = fse[fse["event_type"] == "upgrade"].merge(last_pc.rename("lpc"), left_on="user_id", right_index=True)
back_ids = set(re_up.loc[re_up["event_ts"] > re_up["lpc"], "user_id"])
last_listen = fls.groupby("user_id")["listen_start_ts"].max()
e90["pc"] = e90["user_id"].isin(paid_churn["user_id"]).astype(int)
e90["back"] = (e90["pc"].astype(bool) & e90["user_id"].isin(back_ids)).astype(int)
e90["paid"] = (e90["t"] != "Free").astype(int)
e90["gone"] = (e90["user_id"].map(last_listen) < max_date - pd.Timedelta(days=90)).astype(int)
e90["e"] = pd.qcut(e90["s"], 4, labels=False).astype(int)
e90["eg"] = -1
g90 = e90["f"] == 0
e90.loc[g90, "eg"] = pd.qcut(e90.loc[g90, "s"], 4, labels=False).astype(int)
cubes["early_churn"] = records(
    e90.groupby(SEG + ["e", "eg"]).agg(
        users=("user_id", "count"), sessions=("s", "sum"), seconds=("sec", "sum"), churned=("ch", "sum"),
        paid_cancel=("pc", "sum"), came_back=("back", "sum"), paying=("paid", "sum"), stopped=("gone", "sum"),
    ).reset_index()
)
ENGAGEMENT_BUCKETS = ["Low (Q1)", "Med-Low (Q2)", "Med-High (Q3)", "High (Q4)"]

# Listening before a paid cancellation (churn from Premium or Family): paid-tier sessions 0-90 and
# 90-180 days before it, and paying users who never cancelled a paid plan over the last 90 days of
# data (paid-tier sessions). Each population uses its own last listening day.
paid_fls = fls[fls["subscription_tier"] != "Free"]
pc_rows = fse[(fse["event_type"] == "churn") & (fse["from_tier"] != "Free")]
cd = pc_rows[["user_id", "event_ts"]].rename(columns={"event_ts": "churn_date"})
cl = paid_fls[["user_id", "listen_start_ts", "listen_seconds", "skips", "estimated_revenue_usd"] + SEG].merge(cd, on="user_id", how="inner")
cl["d"] = (cl["churn_date"] - cl["listen_start_ts"]).dt.days
windows = [cl[(cl["d"] >= 0) & (cl["d"] < 90)].assign(w="0_90"), cl[(cl["d"] >= 90) & (cl["d"] < 180)].assign(w="90_180")]
stay = paid_fls[~paid_fls["user_id"].isin(set(pc_rows["user_id"]))]
max_gen = fls.loc[fls["f"] == 0, "listen_start_ts"].max()
recent_all = stay[stay["listen_start_ts"] >= max_date - pd.Timedelta(days=90)]
recent_gen = stay[(stay["f"] == 0) & (stay["listen_start_ts"] >= max_gen - pd.Timedelta(days=90))]
pre = pd.concat(windows + [recent_all.assign(w="stay"), recent_gen.assign(w="stay_g")], ignore_index=True)
cubes["pre_churn"] = records(
    pre.groupby(SEG + ["w"]).agg(
        sessions=("listen_seconds", "size"), users=("user_id", "nunique"), seconds=("listen_seconds", "sum"),
        skips=("skips", "sum"), revenue=("estimated_revenue_usd", "sum"),
    ).reset_index(),
    ["revenue"],
)

# Tier changes: every event with a from-tier, by from and to tier.
mig = fse[fse["from_tier"].notna()].rename(columns={"from_tier": "fr", "to_tier": "to"})
cubes["migration"] = records(mig.groupby(SEG + ["fr", "to"]).size().rename("events").reset_index())

cubes["_meta"] = {"data_end": str(max_date.date()), "segment": "c = home country, t = current tier, f = fraud flag (1 = flagged)"}
cubes["_meta"]["heavy_threshold"] = {"all": int(thr_all), "genuine": int(thr_gen)}
cubes["_meta"]["engagement_buckets"] = ENGAGEMENT_BUCKETS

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

# User-history cubes against both runs' outputs (all users, and EXCLUDE_FRAUD=1 in non_fraud/).
def pick(name, genuine, **keys):
    rows = [x for x in cubes[name] if (not genuine or x["f"] == 0)]
    return [x for x in rows if all(x[k] == v for k, v in keys.items())]

for genuine, out in [(False, OUTPUT_DIR), (True, OUTPUT_DIR / "non_fraud")]:
    tag = "genuine " if genuine else ""
    hk = "hg" if genuine else "h"
    ek = "eg" if genuine else "e"
    fc = json.load(open(out / "free_conversion.json"))
    heavy = pick("free_conv", genuine, **{hk: 1})
    light = pick("free_conv", genuine, **{hk: 0})
    checks.append((f"{tag}heavy free users", sum(x["users"] for x in heavy), fc["heavy_free_users"]))
    checks.append((f"{tag}light free users", sum(x["users"] for x in light), fc["light_free_users"]))
    checks.append((f"{tag}heavy free upgrade %", r(sum(x["upgraded"] for x in heavy) / sum(x["users"] for x in heavy) * 100, 1), fc["heavy_free_conversion_pct"]))
    checks.append((f"{tag}heavy threshold", int(thr_gen if genuine else thr_all), fc["heavy_threshold_sessions"]))
    cbe = pd.read_csv(out / "churn_by_engagement.csv")
    for i, row in cbe.iterrows():
        cells = pick("early_churn", genuine, **{ek: i})
        checks.append((f"{tag}{row['engagement_bucket']} users", sum(x["users"] for x in cells), int(row["user_count"])))
        checks.append((f"{tag}{row['engagement_bucket']} churned", sum(x["churned"] for x in cells), int(row["churned_count"])))
    fu = pd.read_csv(out / "free_upgrades.csv", dtype={"sessions_previous_month": str})
    for _, row in fu.iterrows():
        cells = pick("free_months", genuine, b=row["sessions_previous_month"])
        for cube_key, col in [("months", "free_months"), ("ups", "upgrades"), ("recon", "reconciliation")]:
            checks.append((f"{tag}free months {row['sessions_previous_month']} {col}", sum(x[cube_key] for x in cells), int(row[col])))
    fl = json.load(open(out / "free_upgrades.json"))["lever"]["stretches"]
    for k, v in fl.items():
        for hv, side in [(0, "light"), (1, "heavy")]:
            cells = pick("free_lever", genuine, k=k, hv=hv)
            checks.append((f"{tag}lever {k} {side} months", sum(x["months"] for x in cells), v[f"months_{side}"]))
            checks.append((f"{tag}lever {k} {side} now", sum(x["now"] for x in cells), v[f"{side}_now"]))
            checks.append((f"{tag}lever {k} {side} rate", r(sum(x["ups"] for x in cells) / sum(x["months"] for x in cells), 4), v[f"{side}_rate"]))
    cc = pd.read_csv(out / "cancellation_cost.csv")
    cm = pick("mrr_month", genuine)
    for cube_key, col in [("churns", "churn_events"), ("pcs", "paid_cancellations"), ("back", "came_back")]:
        checks.append((f"{tag}{col}, all months", sum(x[cube_key] for x in cm), int(cc[col].sum())))
    checks.append((f"{tag}MRR not back, all months", r(sum(x["not_back"] for x in cm), 2), r(float(cc["mrr_not_back"].sum()), 2)))
    last12 = cc.tail(12)
    checks.append((f"{tag}paid cancellations, last 12 months", sum(x["pcs"] for x in cm if x["month"] in set(last12["month"])), int(last12["paid_cancellations"].sum())))
    el = pd.read_csv(out / "early_listeners.csv")
    for i, row in el.iterrows():
        cells = pick("early_churn", genuine, **{ek: i})
        for cube_key, col in [("users", "user_count"), ("churned", "any_churn"), ("paid_cancel", "paid_cancel"), ("came_back", "came_back"), ("paying", "paying_now"), ("stopped", "stopped_listening")]:
            checks.append((f"{tag}{row['engagement_bucket']} {col}", sum(x[cube_key] for x in cells), int(row[col])))
    pcb = json.load(open(out / "pre_churn_behavior.json"))
    for w, key in [("0_90", "0_90_days_before_churn"), ("90_180", "90_180_days_before_churn"), ("stay_g" if genuine else "stay", "non_churned_last_90_days")]:
        cells = pick("pre_churn", genuine, w=w)
        n, u_ = sum(x["sessions"] for x in cells), sum(x["users"] for x in cells)
        checks.append((f"{tag}{w} users", u_, pcb[key]["unique_users"]))
        checks.append((f"{tag}{w} sessions per user", r(n / u_, 1), pcb[key]["sessions_per_user"]))
        checks.append((f"{tag}{w} skip %", r(sum(x["skips"] for x in cells) / n * 100, 1), pcb[key]["skip_rate_pct"]))

    tmm = pd.read_csv(out / "tier_migration_matrix.csv", index_col=0)
    for fr in ["Free", "Premium", "Family"]:
        for to in ["Free", "Premium", "Family"]:
            checks.append((f"{tag}{fr} to {to}", sum(x["events"] for x in pick("migration", genuine, fr=fr, to=to)), int(tmm.loc[fr, to])))

# Upgrades by kind against 07's output and against the MRR cube.
dec = json.load(open(OUTPUT_DIR / "december_upgrades.json"))
checks.append(("last-day batch upgrades", sum(x["events"] for x in cubes["upgrades_month"] if x["k"] == "batch"), dec["batch"]["upgrades"]))
checks.append(("Dec 2024 upgrades", sum(x["events"] for x in cubes["upgrades_month"] if x["month"] == "2024-12"), next(y["december_upgrades"] for y in dec["years"] if y["year"] == 2024)))
checks.append(("upgrade MRR, by kind = by month", r(sum(x["mrr"] for x in cubes["upgrades_month"]), 2), r(sum(x["upgrade"] for x in cubes["mrr_month"]), 2)))
failed = [c for c in checks if abs(float(c[1]) - float(c[2])) > 0.011]
for name, got, want in checks:
    print(f"  {'OK ' if (name, got, want) not in failed else 'BAD'} {name}: {got} (outputs: {want})")
if failed:
    raise SystemExit("cube totals do not match the other outputs")

with open(OUTPUT_DIR / "cubes.json", "w") as fh:
    json.dump(cubes, fh, separators=(",", ":"))
print(f"  cubes.json: {', '.join(f'{k} {len(v)}' for k, v in cubes.items() if k != '_meta')}")
