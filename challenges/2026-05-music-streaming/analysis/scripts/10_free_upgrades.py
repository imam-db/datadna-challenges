"""
10 - What separates Free listeners who upgrade
==============================================
04_user_segmentation.py found that heavy Free listeners upgrade 74.7% of the time against 49.6%
for light ones. That figure covers users whose current tier is Free (so every "upgrader" has since
dropped back) and counts all their sessions, including those on a paid tier. This script asks the
question again on users who signed up on Free, using only their listening while still on Free:

- Free months: each 30-day block from signup until the first upgrade (or the end of data).
  For every block after the first: did the user upgrade in it, against their sessions in the
  previous full block. Upgrades are split into user-driven and "reconciliation" (system) ones.
- Listening traits in the previous block (skip rate, session length, discovery, genres, days).
- Cohort: Free signups with 365+ days of data, by sessions in their first 30 days: share
  upgraded within a year and median days to the first upgrade.
- The old figure with only Free-tier sessions counted.

Writes analysis/outputs/free_upgrades.csv (by bucket) and free_upgrades.json.
Honours EXCLUDE_FRAUD=1 through scope.py.
"""

import json

import pandas as pd

from scope import DATA_DIR, OUTPUT_DIR, boot_ci, check_ci, read_csv

fse = read_csv(DATA_DIR / "fact_subscription_event.csv", parse_dates=["event_ts"]).sort_values(["user_id", "event_ts"])
fls = read_csv(DATA_DIR / "fact_listening_session.csv", parse_dates=["listen_start_ts"])
users = read_csv(DATA_DIR / "dim_user.csv").set_index("user_id")
END = fls["listen_start_ts"].max()
BLOCK = 30
BINS = [-1, 0, 2, 5, 15, 10**9]
LABELS = ["0", "1-2", "3-5", "6-15", "16+"]

signup = fse[fse["event_type"] == "signup"].set_index("user_id")
fs = signup.loc[signup["to_tier"] == "Free", ["event_ts"]].rename(columns={"event_ts": "signup"})
first_up = fse[(fse["event_type"] == "upgrade") & fse["user_id"].isin(fs.index)].groupby("user_id").first()
fs["first_up"] = first_up["event_ts"]
fs["trigger"] = first_up["trigger_context"]
fs["stop"] = fs["first_up"].fillna(END)

x = fls[fls["user_id"].isin(fs.index)].merge(fs[["signup", "stop"]], left_on="user_id", right_index=True)
pre = x[(x["listen_start_ts"] >= x["signup"]) & (x["listen_start_ts"] < x["stop"])].copy()
pre_free_share = float((pre["subscription_tier"] == "Free").mean())
pre["m"] = (pre["listen_start_ts"] - pre["signup"]).dt.days // BLOCK
blocks = pre.groupby(["user_id", "m"]).agg(
    s=("session_id", "size"), skip=("skipped", "mean"), sec=("listen_seconds", "mean"),
    disc=("new_artist_discovered", "mean"), genres=("genre_id", "nunique"),
    days=("listen_start_ts", lambda t: t.dt.date.nunique()),
).reset_index()

rows = []
for uid, r in fs.iterrows():
    last = int((r["stop"] - r["signup"]).days // BLOCK)
    for m in range(1, last + 1):
        up = m == last and pd.notna(r["first_up"])
        rows.append((uid, m, up, up and r["trigger"] == "reconciliation"))
pm = pd.DataFrame(rows, columns=["user_id", "m", "up", "recon"])
prev = blocks.assign(m=blocks["m"] + 1)
pm = pm.merge(prev, on=["user_id", "m"], how="left").fillna({"s": 0})
pm["bucket"] = pd.cut(pm["s"], BINS, labels=LABELS).astype(str)
pm["user_up"] = pm["up"] & ~pm["recon"]

by = pm.groupby("bucket").agg(free_months=("up", "size"), upgrades=("up", "sum"), user_driven=("user_up", "sum"), reconciliation=("recon", "sum"))
by = by.reindex(LABELS).reset_index().rename(columns={"bucket": "sessions_previous_month"})
by["upgrade_rate"] = (by["upgrades"] / by["free_months"]).round(4)
by["user_driven_rate"] = (by["user_driven"] / by["free_months"]).round(4)
print(by.to_string(index=False))
by.to_csv(OUTPUT_DIR / "free_upgrades.csv", index=False)

# 95% intervals for the upgrade rate after a month with 16+ sessions and after a month with none, and their gap.
# Free months repeat for a user, so whole users are resampled.
def rate(x, bucket):
    y = x.loc[x["bucket"].eq(bucket), "up"]
    return y.mean() * 100


heavy_ci = boot_ci(pm, "user_id", lambda x: rate(x, "16+"))
none_ci = boot_ci(pm, "user_id", lambda x: rate(x, "0"))
gap_ci = boot_ci(pm, "user_id", lambda x: rate(x, "16+") - rate(x, "0"))
check_ci(heavy_ci, rate(pm, "16+"), "16+ rate"); check_ci(none_ci, rate(pm, "0"), "none rate")
check_ci(gap_ci, rate(pm, "16+") - rate(pm, "0"), "gap")
intervals = {"heavy_pct": round(rate(pm, "16+"), 1), "heavy_ci": [round(x, 1) for x in heavy_ci],
             "none_pct": round(rate(pm, "0"), 1), "none_ci": [round(x, 1) for x in none_ci], "gap_ci": [round(x, 1) for x in gap_ci]}
print("upgrade rate 95% CI:", intervals)

# Listening traits, months with at least one session in the previous block, in thirds.
active = pm[pm["s"] > 0].copy()
traits = {}
for col in ["skip", "sec", "disc", "genres", "days"]:
    t = pd.qcut(active[col].rank(method="first"), 3, labels=["low", "mid", "high"])
    traits[col] = {k: round(float(v), 3) for k, v in active.groupby(t, observed=True)["up"].mean().items()}
print("Upgrade rate by trait third (active months):", traits)

# Cohort: first 30 days, users with a year of data.
c = fs[(END - fs["signup"]).dt.days >= 365].copy()
s30 = pre[pre["m"] == 0].groupby("user_id").size()
c["s30"] = s30.reindex(c.index).fillna(0)
c["days_to_up"] = (c["first_up"] - c["signup"]).dt.days
c["q"] = pd.qcut(c["s30"].rank(method="first"), 4, labels=False)
cohort = [
    {
        "quartile": f"Q{q + 1}",
        "users": int(len(g)),
        "avg_sessions_30d": round(float(g["s30"].mean()), 1),
        "upgraded_within_365d": round(float((g["days_to_up"] <= 365).mean()), 3),
        "median_days_to_upgrade": float(g["days_to_up"].median()),
    }
    for q, g in c.groupby("q")
]
print("Cohort by first-30-day sessions:", cohort)

# Traits of users (Free signups with a year of data): upgraded within a year.
c = c.join(users[["country_code", "age"]])
c["within"] = c["days_to_up"] <= 365
by_country = c.groupby("country_code")["within"].mean().round(3)

# The old figure, current Free users, with and without paid-tier sessions.
cur_free = users.index[users["subscription_tier"] == "Free"]
sess = fls[fls["user_id"].isin(cur_free)]
d = pd.DataFrame({"all": sess.groupby("user_id").size()})
d["free"] = sess[sess["subscription_tier"] == "Free"].groupby("user_id").size().reindex(d.index).fillna(0)
d["up"] = d.index.isin(fse.loc[fse["event_type"] == "upgrade", "user_id"])
old = {}
for col in ["all", "free"]:
    heavy = d[col] >= d[col].quantile(0.75)
    old[col] = {"heavy": round(float(d.loc[heavy, "up"].mean()), 3), "light": round(float(d.loc[~heavy, "up"].mean()), 3)}

# --- Every Free stretch, for the upgrade lever ---
# A stretch starts when an event sets the tier to Free (signup, downgrade or churn) and ends at the next
# event that sets a paid tier, or the end of data. "first" = it started with the signup.
ev = fse.loc[fse["to_tier"].notna(), ["user_id", "event_ts", "event_type", "to_tier"]]
stretches = []
for uid, g in ev.groupby("user_id", sort=False):
    start = kind = None
    for t, et, tier in zip(g["event_ts"], g["event_type"], g["to_tier"]):
        if tier == "Free" and start is None:
            start, kind = t, et
        elif tier != "Free" and start is not None:
            stretches.append((uid, start, t, True, kind == "signup"))
            start = None
    if start is not None:
        stretches.append((uid, start, END, False, kind == "signup"))
st = pd.DataFrame(stretches, columns=["user_id", "start", "end", "up", "first"])
sx = fls[["user_id", "listen_start_ts"]].merge(st.reset_index(), on="user_id")
sx = sx[(sx["listen_start_ts"] >= sx["start"]) & (sx["listen_start_ts"] < sx["end"])]
sx_n = sx.assign(m=(sx["listen_start_ts"] - sx["start"]).dt.days // BLOCK).groupby(["index", "m"]).size()
srows = []
for i, r in st.iterrows():
    last = int((r["end"] - r["start"]).days // BLOCK)
    for m in range(1, last + 1):
        srows.append((r["first"], int(sx_n.get((i, m - 1), 0)) > 5, m == last and r["up"]))
sm = pd.DataFrame(srows, columns=["first", "heavy", "up"])
rates = sm.groupby(["first", "heavy"])["up"].agg(["size", "sum"])

# Users on Free now, by their current stretch and their sessions in the last 30 days.
open_st = st[~st["up"]].set_index("user_id")
cur = users.index[users["subscription_tier"] == "Free"]
recent = fls[fls["listen_start_ts"] > END - pd.Timedelta(days=BLOCK)].groupby("user_id").size()
pool = pd.DataFrame({"first": open_st["first"].reindex(cur).fillna(False).astype(bool), "heavy": recent.reindex(cur).fillna(0) > 5})
pool_n = pool.groupby(["first", "heavy"]).size()

lever = {"stretches": {}, "light_now": int((~pool["heavy"]).sum()), "heavy_now": int(pool["heavy"].sum()), "extra_paying_after_a_year": 0.0}
for first in [True, False]:
    k = "first" if first else "later"
    r_l = rates.loc[(first, False), "sum"] / rates.loc[(first, False), "size"]
    r_h = rates.loc[(first, True), "sum"] / rates.loc[(first, True), "size"]
    n_l = int(pool_n.get((first, False), 0))
    extra = n_l * ((1 - r_l) ** 12 - (1 - r_h) ** 12)
    lever["stretches"][k] = {"light_rate": round(float(r_l), 4), "heavy_rate": round(float(r_h), 4), "light_now": n_l,
                             "heavy_now": int(pool_n.get((first, True), 0)), "months_light": int(rates.loc[(first, False), "size"]),
                             "months_heavy": int(rates.loc[(first, True), "size"]), "extra_after_a_year": round(float(extra), 2)}
    lever["extra_paying_after_a_year"] += float(extra)
lever["extra_paying_after_a_year"] = round(lever["extra_paying_after_a_year"], 2)
print("Upgrade lever (light Free listeners upgrading at the heavy rate):", json.dumps(lever, indent=2))

summary = {
    "free_signups": int(len(fs)),
    "free_signups_upgraded": int(fs["first_up"].notna().sum()),
    "median_days_to_first_upgrade": float((fs["first_up"] - fs["signup"]).dt.days.median()),
    "first_upgrade_reconciliation_share": round(float((fs["trigger"] == "reconciliation").sum() / fs["first_up"].notna().sum()), 3),
    "pre_upgrade_sessions_on_free": round(pre_free_share, 3),
    "free_months": int(len(pm)),
    "traits": traits,
    "cohort": cohort,
    "upgraded_within_365d_by_country": {k: float(v) for k, v in by_country.items()},
    "old_metric": old,
    "current_free_upgraders_now_free": int(d["up"].sum()),
    "lever": lever,
    "intervals": intervals,
}
print(json.dumps({k: v for k, v in summary.items() if k not in ("traits", "cohort")}, indent=2))
with open(OUTPUT_DIR / "free_upgrades.json", "w") as fh:
    json.dump(summary, fh, indent=2)
print("  wrote free_upgrades.csv and free_upgrades.json")
