"""
11 - 95% intervals for recommendation 2
=======================================
Recommendation 2 rests on two results: paying users' sessions get shorter before a paid cancellation
(01_revenue_subscription.py), and most cancellers come back, so little MRR is lost for good
(09_cancellation_cost.py). Both come from few users. This script puts 95% intervals beside them.

Whole users are resampled (2,000 times, fixed seed), keeping all of a user's sessions and cancellations
together, so the two windows before a cancellation stay paired. For MRR a month every user is resampled,
not only those who cancelled, so the number of cancellations varies too.

Writes analysis/outputs/cancellation_intervals.json. Honours EXCLUDE_FRAUD=1 through scope.py.
"""

import json

import numpy as np
import pandas as pd

from scope import DATA_DIR, OUTPUT_DIR, check_ci, ci_round, read_csv, wilson_ci

REPS, SEED = 2000, 2026
users = read_csv(DATA_DIR / "dim_user.csv")["user_id"]
fse = read_csv(DATA_DIR / "fact_subscription_event.csv", parse_dates=["event_ts"])
fls = read_csv(DATA_DIR / "fact_listening_session.csv", parse_dates=["listen_start_ts"])
END = fls["listen_start_ts"].max()
rng = np.random.default_rng(SEED)
# How often each user is drawn in each resample.
W = rng.multinomial(len(users), np.full(len(users), 1 / len(users)), size=REPS).astype(float)


def ci(vals):
    return [float(x) for x in np.nanpercentile(vals, [2.5, 97.5])]


def per_user(s):
    return s.reindex(users).fillna(0).to_numpy(dtype=float)


paid_churn = fse[(fse["event_type"] == "churn") & (fse["from_tier"] != "Free")]
paid = fls[fls["subscription_tier"] != "Free"]
m = paid.merge(paid_churn[["user_id", "event_ts"]], on="user_id")
days = (m["event_ts"] - m["listen_start_ts"]).dt.days
windows = {
    "last_90": m[(days >= 0) & (days < 90)],
    "before_90_180": m[(days >= 90) & (days < 180)],
    "never_cancelled": paid[~paid["user_id"].isin(paid_churn["user_id"]) & (paid["listen_start_ts"] >= END - pd.Timedelta(90, unit="D"))],
}
point, sims, out = {}, {}, {}
for name, df in windows.items():
    g = df.groupby("user_id")["listen_seconds"]
    total, n = per_user(g.sum()), per_user(g.count())
    point[name] = total.sum() / n.sum()
    sims[name] = (W @ total) / (W @ n)
    out[name] = {"seconds": round(point[name], 1), "ci": ci_round(ci(sims[name])), "users": int((n > 0).sum())}
    check_ci(ci(sims[name]), point[name], name)
for other in ("before_90_180", "never_cancelled"):
    p = (point["last_90"] / point[other] - 1) * 100
    c = ci((sims["last_90"] / sims[other] - 1) * 100)
    check_ci(c, p, other)
    out[f"change_vs_{other}_pct"] = {"value": round(p, 1), "ci": ci_round(c)}

# Cancellations in the last year of data: the same definitions as 09.
ups = fse.loc[fse["event_type"] == "upgrade", ["user_id", "event_ts"]].rename(columns={"event_ts": "back_ts"}).sort_values("back_ts")
c = pd.merge_asof(paid_churn.sort_values("event_ts"), ups, left_on="event_ts", right_on="back_ts", by="user_id", direction="forward", allow_exact_matches=False)
c = c[c["event_ts"].dt.year == END.year].copy()
c["mrr"] = -c["mrr_change_usd"]
c["missed"] = c["mrr"] * (c["back_ts"].fillna(END.normalize()) - c["event_ts"]).dt.days / (365.25 / 12)
gone = c[c["back_ts"].isna()]
n_u, missed_u = per_user(c.groupby("user_id").size()), per_user(c.groupby("user_id")["missed"].sum())
lost_u, gone_u = per_user(c.groupby("user_id")["mrr"].sum()), per_user(gone.groupby("user_id")["mrr"].sum())
back = len(c) - len(gone)


def put(key, value, sim, d=2):
    q = ci(sim)
    check_ci(q, value, key)
    out[key] = {"value": round(float(value), d), "ci": ci_round(q, d)}


put("mrr_lost_per_month", lost_u.sum() / 12, W @ lost_u / 12)
put("mrr_not_back_per_month", gone_u.sum() / 12, W @ gone_u / 12)
put("missed_per_cancellation", missed_u.sum() / n_u.sum(), (W @ missed_u) / (W @ n_u))
# Saving a quarter of the ones that did not come back, kept after a year.
put("kept_after_year_at_25pct", gone_u.sum() * 0.25, W @ gone_u * 0.25)
out["came_back"] = {"value": back, "of": len(c), "not_back": len(gone), "pct": round(back / len(c) * 100, 1), "ci": [round(x * 100, 1) for x in wilson_ci(back, len(c))]}

print(json.dumps(out, indent=2))
with open(OUTPUT_DIR / "cancellation_intervals.json", "w") as fh:
    json.dump(out, fh, indent=2)
