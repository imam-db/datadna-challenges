"""
08 - Do heavy early listeners really leave?
============================================
02_listening_behaviour.py found that users with the most sessions in their first 90 days have
the most churn events. This script checks what those churn events are:

- any churn: at least one churn event (what 02 counts);
- paid cancellation: a churn event from Premium or Family (one that loses MRR);
- came back: after their last paid cancellation the user upgraded again;
- paying now: current tier in dim_user is Premium or Family;
- stopped listening: no session in the last 90 days of the data.

It also rules out two simpler explanations: time since signup (a fixed 365-day window) and
signup year.

Writes analysis/outputs/early_listeners.csv (one row per quartile) and early_listeners.json.
Honours EXCLUDE_FRAUD=1 through scope.py: quartiles are then those of users without a flag.
"""

import json

import pandas as pd

from scope import DATA_DIR, OUTPUT_DIR, read_csv

fse = read_csv(DATA_DIR / "fact_subscription_event.csv", parse_dates=["event_ts"]).sort_values(["user_id", "event_ts"])
fls = read_csv(DATA_DIR / "fact_listening_session.csv", parse_dates=["listen_start_ts"])
users = read_csv(DATA_DIR / "dim_user.csv")

END = fls["listen_start_ts"].max()
BUCKETS = ["Low (Q1)", "Med-Low (Q2)", "Med-High (Q3)", "High (Q4)"]

signup = fse.loc[fse["event_type"] == "signup", ["user_id", "event_ts"]].rename(columns={"event_ts": "signup"})
x = fls[["user_id", "session_id", "listen_start_ts"]].merge(signup, on="user_id")
x["d"] = (x["listen_start_ts"] - x["signup"]).dt.days
s90 = x[(x["d"] >= 0) & (x["d"] < 90)].groupby("user_id").size().rename("s90")

u = s90.reset_index().merge(signup, on="user_id").merge(users[["user_id", "subscription_tier"]], on="user_id")
u["q"] = pd.qcut(u["s90"], 4, labels=False).astype(int)

churn = fse[fse["event_type"] == "churn"]
paid = churn[churn["from_tier"] != "Free"]
last_paid = paid.groupby("user_id")["event_ts"].last()
ups = fse[fse["event_type"] == "upgrade"].merge(last_paid.rename("lpc"), left_on="user_id", right_index=True)
came_back = set(ups.loc[ups["event_ts"] > ups["lpc"], "user_id"])
first_churn = churn.groupby("user_id")["event_ts"].first()
last_session = fls.groupby("user_id")["listen_start_ts"].max()

u["any_churn"] = u["user_id"].isin(churn["user_id"])
u["paid_cancel"] = u["user_id"].isin(paid["user_id"])
u["came_back"] = u["paid_cancel"] & u["user_id"].isin(came_back)
u["paying_now"] = u["subscription_tier"] != "Free"
u["stopped"] = u["user_id"].map(last_session) < END - pd.Timedelta(days=90)
u["free_churn_only"] = u["any_churn"] & ~u["paid_cancel"]
u["mrr_lost"] = u["user_id"].map(paid.groupby("user_id")["mrr_change_usd"].sum()).fillna(0)
days_to_churn = (u["user_id"].map(first_churn) - u["signup"]).dt.days
u["churn_365"] = days_to_churn <= 365
u["year"] = u["signup"].dt.year

rows = []
for q, g in u.groupby("q"):
    cancellers = g[g["paid_cancel"]]
    long_enough = g[(END - g["signup"]).dt.days >= 365]
    rows.append({
        "engagement_bucket": BUCKETS[q],
        "user_count": len(g),
        "avg_sessions_90d": round(float(g["s90"].mean()), 1),
        "any_churn": int(g["any_churn"].sum()),
        "free_churn_only": int(g["free_churn_only"].sum()),
        "paid_cancel": int(g["paid_cancel"].sum()),
        "came_back": int(g["came_back"].sum()),
        "came_back_rate": round(float(cancellers["came_back"].mean()), 3) if len(cancellers) else None,
        "paying_now": int(g["paying_now"].sum()),
        "stopped_listening": int(g["stopped"].sum()),
        "mrr_lost": round(float(g["mrr_lost"].sum()), 2),
        "churn_within_365d_rate": round(float(long_enough["churn_365"].mean()), 3),
        "users_365d": len(long_enough),
    })
out = pd.DataFrame(rows)
print(out.to_string(index=False))
out.to_csv(OUTPUT_DIR / "early_listeners.csv", index=False)

by_year = u.pivot_table(index="year", columns="q", values="any_churn", aggfunc="mean").round(3)
by_year.columns = [BUCKETS[c] for c in by_year.columns]
print("\nAny churn by signup year and quartile:\n", by_year.to_string())

summary = {
    "last_day": str(END.date()),
    "churn_events": int(len(churn)),
    "free_to_free_churn_events": int((churn["from_tier"] == "Free").sum()),
    "users_with_churn": int(churn["user_id"].nunique()),
    "users_listening_after_last_churn": int(
        (fls.merge(churn.groupby("user_id")["event_ts"].last().rename("lc"), left_on="user_id", right_index=True)
         .query("listen_start_ts > lc")["user_id"].nunique())
    ),
    "any_churn_by_signup_year": {str(y): {k: (None if pd.isna(v) else float(v)) for k, v in r.items()} for y, r in by_year.iterrows()},
}
print(json.dumps({k: v for k, v in summary.items() if k != "any_churn_by_signup_year"}, indent=2))
with open(OUTPUT_DIR / "early_listeners.json", "w") as fh:
    json.dump(summary, fh, indent=2)
print("  wrote early_listeners.csv and early_listeners.json")
