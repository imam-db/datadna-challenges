"""
09 - What cancellations really cost
===================================
Recommendation 2 sized a retention offer against "about 15 cancellations a month, costing about
$60 of MRR". 08_early_listeners.py showed that most churn events are not users leaving, so this
script recounts:

- churn events: every churn event (what 01 counts);
- paid cancellations: churn events from Premium or Family, the only ones that lose MRR;
- came back: the user upgraded again after that cancellation, before the end of the data;
- MRR not back: MRR of the paid cancellations with no later upgrade;
- months off: for each paid cancellation, months until the next upgrade (or the end of data),
  times the MRR lost, i.e. the subscription revenue actually missed.

Writes analysis/outputs/cancellation_cost.csv (by month) and cancellation_cost.json (2024 summary).
Honours EXCLUDE_FRAUD=1 through scope.py.
"""

import json

import pandas as pd

from scope import DATA_DIR, OUTPUT_DIR, read_csv

fse = read_csv(DATA_DIR / "fact_subscription_event.csv", parse_dates=["event_ts"])
fls = read_csv(DATA_DIR / "fact_listening_session.csv", parse_dates=["listen_start_ts"])
END = fls["listen_start_ts"].max().normalize()
DAYS_PER_MONTH = 365.25 / 12

churn = fse[fse["event_type"] == "churn"].sort_values("event_ts")
ups = fse.loc[fse["event_type"] == "upgrade", ["user_id", "event_ts"]].rename(columns={"event_ts": "back_ts"}).sort_values("back_ts")
c = pd.merge_asof(churn, ups, left_on="event_ts", right_on="back_ts", by="user_id", direction="forward", allow_exact_matches=False)
c["paid"] = c["from_tier"] != "Free"
c["back"] = c["paid"] & c["back_ts"].notna()
c["days_off"] = (c["back_ts"].fillna(END) - c["event_ts"]).dt.days
c["mrr_months_lost"] = -c["mrr_change_usd"] * c["days_off"] / DAYS_PER_MONTH
c["month"] = c["event_ts"].dt.to_period("M").astype(str)

monthly = c.groupby("month").agg(
    churn_events=("event_id", "count"),
    paid_cancellations=("paid", "sum"),
    came_back=("back", "sum"),
    mrr_lost=("mrr_change_usd", "sum"),
).reset_index()
monthly["mrr_not_back"] = c[c["paid"] & ~c["back"]].groupby("month")["mrr_change_usd"].sum().reindex(monthly["month"]).fillna(0).values
monthly = monthly.round(2)
monthly.to_csv(OUTPUT_DIR / "cancellation_cost.csv", index=False)
print(monthly.tail(12).to_string(index=False))

y = c[c["event_ts"].dt.year == END.year]
p = y[y["paid"]]
back = p[p["back"]]
first_half = p[p["event_ts"] < pd.Timestamp(f"{END.year}-07-01")]
follow = c[c["paid"] & (c["event_ts"] <= END - pd.Timedelta(days=180))]
summary = {
    "year": int(END.year),
    "churn_events_per_month": round(len(y) / 12, 1),
    "paid_cancellations": int(len(p)),
    "paid_cancellations_per_month": round(len(p) / 12, 1),
    "mrr_lost_per_month": round(float(-p["mrr_change_usd"].sum() / 12), 2),
    "came_back": int(len(back)),
    "median_days_to_come_back": float(back["days_off"].median()) if len(back) else None,
    "mrr_not_back_per_month": round(float(-p.loc[~p["back"], "mrr_change_usd"].sum() / 12), 2),
    "revenue_missed": round(float(p["mrr_months_lost"].sum()), 2),
    "revenue_missed_per_cancellation": round(float(p["mrr_months_lost"].mean()), 2) if len(p) else None,
    "first_half_paid_cancellations": int(len(first_half)),
    "first_half_came_back": int(first_half["back"].sum()),
    "all_years_with_180_days": int(len(follow)),
    "all_years_back_within_180_days": round(float((follow["back"] & (follow["days_off"] <= 180)).mean()), 3),
    "all_years_back_ever": round(float(follow["back"].mean()), 3),
}
# Signup cohorts by year: any churn event, a paid cancellation, a paid cancellation never followed by an
# upgrade ("lost"), and no session in the last 90 days of data.
signups = fse.loc[fse["event_type"] == "signup", ["user_id", "event_ts"]]
lost_ids = set(c.loc[c["paid"] & ~c["back"], "user_id"])
last_listen = fls.groupby("user_id")["listen_start_ts"].max()
cohorts = {}
for yr, g in signups.groupby(signups["event_ts"].dt.year):
    ids = g["user_id"]
    cohorts[str(yr)] = {
        "users": int(len(ids)),
        "any_churn": round(float(ids.isin(churn["user_id"]).mean()), 3),
        "paid_cancellation": round(float(ids.isin(c.loc[c["paid"], "user_id"]).mean()), 3),
        "lost": round(float(ids.isin(lost_ids).mean()), 3),
        "stopped_listening": round(float((ids.map(last_listen) < END - pd.Timedelta(days=90)).mean()), 3),
    }
summary["signup_cohorts"] = cohorts
print(json.dumps(summary, indent=2))
with open(OUTPUT_DIR / "cancellation_cost.json", "w") as fh:
    json.dump(summary, fh, indent=2)
print("  wrote cancellation_cost.csv and cancellation_cost.json")
