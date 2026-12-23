"""Suez and volume: does March 2021 stand out in movements or duration, and what did change over the four years?"""
import math

import numpy as np
import pandas as pd

from common import SEED, corr_ci, diff_ci, load, mean_ci, r, shuffle_test, write

m = load()["m"]
y, sd, mean = m["hours"].to_numpy(), m["hours"].std(ddof=1), m["hours"].mean()
days = pd.date_range("2021-01-01", "2024-12-31")
per_day = m.groupby("date").size().reindex(days, fill_value=0)

years = []
for yr, g in m.groupby("fiscal_year"):
    n, dd = len(g), int((days.year == yr).sum())
    years.append({"year": int(yr), "movements": n, "ci": r([n - 1.96 * math.sqrt(n), n + 1.96 * math.sqrt(n)], 0), "per_day": r(n / dd, 2), "containers": int(g["containers"].sum()),
                  "per_movement": r(g["containers"].mean()), "hours": r(g["hours"].mean()), "hours_ci": r(mean_ci(g["hours"]))})
a, b = years[0]["movements"], years[-1]["movements"]
ratio, se = b / a, math.sqrt(1 / a + 1 / b)
growth = {"pct": r((ratio - 1) * 100), "ci": r([(ratio * math.exp(s * 1.96 * se) - 1) * 100 for s in (-1, 1)])}

# ---- months: movements against the year's own daily rate, durations against the overall average ----
rate = {q["year"]: q["movements"] / (366 if q["year"] == 2024 else 365) for q in years}
months = []
for k, g in m.groupby("month_id"):
    p = pd.Period(k)
    e, n = rate[p.year] * p.days_in_month, len(g)
    months.append({"month": k, "movements": n, "expected": r(e), "low": r(e - 1.96 * math.sqrt(e)), "high": r(e + 1.96 * math.sqrt(e)), "hours": r(g["hours"].mean()),
                   "hours_low": r(mean - 1.96 * sd / math.sqrt(n)), "hours_high": r(mean + 1.96 * sd / math.sqrt(n))})
out_n = [q["month"] for q in months if not q["low"] <= q["movements"] <= q["high"]]
out_h = [q["month"] for q in months if not q["hours_low"] <= q["hours"] <= q["hours_high"]]
# Is the spread of monthly counts around the yearly rate more than chance?
obs = sum((q["movements"] - q["expected"]) ** 2 / q["expected"] for q in months)
rng = np.random.default_rng(SEED)
lam = np.array([q["expected"] for q in months])
sim = rng.poisson(lam, (5000, 48))
month_p = float((((sim - lam) ** 2 / lam).sum(axis=1) >= obs).mean())
trend_r, trend_ci = corr_ci(np.arange(48), [q["hours"] for q in months])

# ---- the blockage, 23 to 29 March 2021, and the four weeks after ----
year_rate = rate[2021]


def window(start, end):
    s = m[(m["date"] >= start) & (m["date"] <= end)]
    nd = (pd.Timestamp(end) - pd.Timestamp(start)).days + 1
    e = year_rate * nd
    o = m[(m["fiscal_year"] == 2021) & ~m.index.isin(s.index)]
    d, ci = diff_ci(s["hours"], o["hours"])
    return {"from": start, "to": end, "movements": len(s), "expected": r(e), "low": r(e - 1.96 * math.sqrt(e), 0), "high": r(e + 1.96 * math.sqrt(e), 0), "hours": r(s["hours"].mean()), "diff": r(d), "diff_ci": r(ci),
            "containers": r(s["containers"].mean())}


windows = {"blockage": window("2021-03-23", "2021-03-29"), "after": window("2021-03-30", "2021-04-26"), "before": window("2021-02-23", "2021-03-22")}
w = m[(m["date"] >= "2021-03-23") & (m["date"] <= "2021-04-26")]
rest = m[(m["fiscal_year"] == 2021) & ~m.index.isin(w.index)]
hubs = []
for h in ["AMER", "APAC", "EMEA", "LATAM"]:
    s, o = w[w["hub"] == h], rest[rest["hub"] == h]
    e = len(o) / 330 * 35
    dh, ci = diff_ci(s["hours"], o["hours"])
    hubs.append({"hub": h, "movements": len(s), "expected": r(e), "diff": r(dh), "diff_ci": r(ci)})
# How many days would the smallest visible change in duration need? 80% power for the five weeks.
detect = (1.96 + 0.84) * sd * math.sqrt(1 / len(w) + 1 / len(rest))
detect_n = (1.96 + 0.84) * math.sqrt(year_rate * 7) / (year_rate * 7) * 100

# ---- hub by month: 192 cells ----
cells = m.groupby(["hub", "month_id"])["hours"].agg(["size", "mean"])
cell_out = int(((cells["mean"] - mean).abs() > 1.96 * sd / np.sqrt(cells["size"])).sum())
cell_p = shuffle_test(y, m["hub"] + m["month_id"], 2000)["p"]

daily = [{"day": str(d.date()), "movements": int(n)} for d, n in per_day["2021-02-22":"2021-05-02"].items()]
weeks = []
for s in pd.date_range("2021-01-05", "2021-12-28", freq="7D"):
    e_ = s + pd.DateOffset(days=6)
    if e_.year > 2021:
        break
    g = m[(m["date"] >= s) & (m["date"] <= e_)]
    weeks.append({"week": str(s.date()), "movements": len(g), "hours": r(g["hours"].mean())})
low_w = r(year_rate * 7 - 1.96 * math.sqrt(year_rate * 7))
high_w = r(year_rate * 7 + 1.96 * math.sqrt(year_rate * 7))
wk_out = [q["week"] for q in weeks if not low_w <= q["movements"] <= high_w]

wk = np.array([q["movements"] for q in weeks], float)
sim_w = rng.multinomial(int(wk.sum()), [1 / len(wk)] * len(wk), 5000)
week_p = float((((sim_w - wk.mean()) ** 2).sum(axis=1) >= ((wk - wk.mean()) ** 2).sum()).mean())
# The same test with the weeks starting on each of the seven days: a real wobble would not depend on that choice.
y21 = per_day["2021"].to_numpy()
starts = []
for o in range(7):
    v = np.array([y21[o + i * 7:o + i * 7 + 7].sum() for i in range(51)], float)
    sv = rng.multinomial(int(v.sum()), [1 / 51] * 51, 5000)
    starts.append(float((((sv - v.mean()) ** 2).sum(axis=1) >= ((v - v.mean()) ** 2).sum()).mean()))
print("weeks p", week_p, "by start day", starts)

print(years, growth, sep="\n")
print("months outside (movements)", out_n, "p", month_p, "| (hours)", out_h, "expected 2.4 each; trend r", trend_r, trend_ci)
for k, v in windows.items():
    print(k, v)
print(hubs, f"detect {detect:.0f} h, {detect_n:.0f}% movements in a week", sep="\n")
print("cells", len(cells), cell_out, cell_p, "weeks outside", wk_out, low_w, high_w, len(weeks))
write("suez.json", {
    "years": years, "growth": growth, "months": months, "outside_movements": out_n, "outside_hours": out_h, "month_p": r(month_p, 2),
    "windows": windows, "hubs": hubs, "detect": {"hours": r(detect), "movements_pct": r(detect_n, 0)}, "cells": {"count": len(cells), "outside": cell_out, "expected": r(len(cells) * 0.05), "p": r(cell_p, 2)},
    "weeks": weeks, "week_band": {"expected": r(year_rate * 7), "low": low_w, "high": high_w, "outside": wk_out, "p_low": r(min(starts), 2), "p_high": r(max(starts), 2)},
})
