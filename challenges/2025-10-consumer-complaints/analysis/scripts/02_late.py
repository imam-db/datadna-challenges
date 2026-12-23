"""Answers after the deadline: when they began, how big the two waves were, and when an alarm would have rung."""
import numpy as np

from common import LAST_ANSWERED, load, months, r, share, write

f = load()
d = f[f["closed"] & (f["received"] <= LAST_ANSWERED)].copy()
monthly = [{"month": k, **share(d.loc[d["received"] == k, "late"])} for k in months("2017-05", LAST_ANSWERED)]

# The usual level is everything before 2021. The alarm: a week above usual + 3 standard deviations, with at least five late answers.
usual = d[d["received"] < "2021-01"]
p0 = usual["late"].mean()
d["week"] = d["date_received"].dt.to_period("W").dt.start_time
w = d.groupby("week")["late"].agg(["sum", "size"])
w["pct"] = w["sum"] / w["size"] * 100
w["limit"] = (p0 + 3 * np.sqrt(p0 * (1 - p0) / w["size"])) * 100
w["alarm"] = (w["pct"] > w["limit"]) & (w["sum"] >= 5)
weekly = [{"week": str(k.date()), "k": int(v["sum"]), "n": int(v["size"]), "pct": r(v["pct"]), "limit": r(v["limit"], 2), "alarm": bool(v["alarm"])}
          for k, v in w.loc["2020-07-01":"2023-05-22"].iterrows()]
first = next(x for x in weekly if x["alarm"] and x["week"] >= "2021-01")
peak = max(weekly, key=lambda x: x["pct"])
since = [x for x in weekly if x["week"] >= first["week"]]

span = d[d["received"] >= "2021-06"]
total = {**share(span["late"]), "at_usual": round(p0 * len(span))}
waves = {"first": months("2021-06", "2021-10"), "second": months("2023-01", "2023-03")}
products = []
for p, q in d.groupby("product"):
    a, b = (q[q["received"].isin(x)] for x in waves.values())
    if len(a) >= 100 and len(b) >= 60:
        products.append({"product": p, "first": share(a["late"]), "second": share(b["late"]), "before": share(q[q["received"] < "2021-01"]["late"])})
products.sort(key=lambda x: -x["first"]["pct"])
write("late.json", {
    "monthly": monthly, "weekly": weekly, "usual": {**share(usual["late"]), "pct": r(p0 * 100, 2)}, "first_alarm": first, "peak_week": peak, "peak_month": max(monthly, key=lambda x: x["pct"]),
    "alarm_weeks": sum(x["alarm"] for x in since), "weeks_since": len(since), "early_alarms": [x["week"] for x in weekly if x["alarm"] and x["week"] < "2021-01"], "total": total,
    "waves": {k: share(d[d["received"].isin(v)]["late"]) for k, v in waves.items()}, "products": products,
})
print(p0, first, peak, total, sum(x["alarm"] for x in since), len(since), [x["week"] for x in weekly if x["alarm"] and x["week"] < "2021-01"], *products, *monthly[-6:], sep="\n")
