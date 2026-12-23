"""Which stores, formats and regions make money, and why: monthly profit and loss of 60 stores over 24 months."""
import math

import numpy as np

from common import FORMATS, STATUS, boot_ci, ci_round, load, mean_ci, r, slope_ci, write

m = load()["month"]
m["quarter"] = m["month_id"].str[:4] + " Q" + ((m["month_id"].str[-2:].astype(int) + 2) // 3).astype(str)
m["left"] = m["revenue"] - m["cogs"] - m["redemption"]  # what is left of sales for rent, staffing and profit
MONEY = ["revenue", "cogs", "rent", "staffing", "redemption", "profit"]


def totals(df):
    t = df[MONEY].sum()
    n = df["store_id"].nunique()
    return {"stores": int(n), "margin": r(t["profit"] / t["revenue"] * 100), **{k: r(t[k] / len(df), 0) for k in MONEY},
            "loss_months_pct": r((df["profit"] < 0).mean() * 100), "sqft": r(df["revenue_per_sqft_gbp"].mean()), "footfall": r(df["avg_daily_footfall"].mean(), 0)}


def margin_ci(df):
    return ci_round(boot_ci(df, "store_id", ["profit", "revenue"], lambda s: s["profit"] / s["revenue"] * 100))


estate = {**totals(m), "ci": margin_ci(m), "revenue_total": r(m["revenue"].sum(), 0), "profit_total": r(m["profit"].sum(), 0)}
assert abs(estate["margin"] - 18.8) < 0.05, estate["margin"]
by_year = [{"year": int(y), **totals(g)} for y, g in m.groupby("year")]
by_format = [{"format": f, **totals(m[m["store_format"].eq(f)])} for f in FORMATS]
by_format[0]["ci"] = margin_ci(m[m["store_format"].eq(FORMATS[0])])  # two hubs are too few for an interval

regions = []
for name, g in m.groupby("region"):
    regions.append({"region": name, **totals(g), "ci": margin_ci(g), "loss": int(g["status"].isin(STATUS[3:]).sum()), "months": len(g)})
regions.sort(key=lambda x: -x["margin"])
london, rest = m[m["region"].eq("London")], m[m["region"].ne("London")]
london_rest = {"london": totals(london), "rest": totals(rest), "rest_ci": margin_ci(rest)}

# One row per store: its monthly averages, and a 95% interval for mean monthly profit over its 24 months.
stores = []
for (sid, name), g in m.groupby(["store_id", "store_name"]):
    first, ci = g.iloc[0], mean_ci(g["profit"])
    p23, p24 = (g[g["year"].eq(y)].sort_values("month_id")["profit"].to_numpy() for y in (2023, 2024))
    se = float(np.sqrt(p23.var(ddof=1) / 12 + p24.var(ddof=1) / 12))
    stores.append({
        "store": name.replace("Sunrise Coffee ", ""), "region": first["region"], "format": first["store_format"], "state": first["store_status"],
        **{k: r(g[k].mean(), 0) for k in ("revenue", "left", "rent", "staffing", "profit")}, "ci": ci_round(ci, 0),
        "margin": r(g["profit"].sum() / g["revenue"].sum() * 100), "loss_months": int((g["profit"] < 0).sum()),
        "revenue_2023": r(g.loc[g["year"].eq(2023), "revenue"].mean(), 0), "revenue_2024": r(g.loc[g["year"].eq(2024), "revenue"].mean(), 0),
        "quarters": [r(x, 0) for x in g.groupby("quarter")["profit"].mean()],
        "change": r(p24.mean() - p23.mean(), 0), "change_ci": ci_round([p24.mean() - p23.mean() - 2.074 * se, p24.mean() - p23.mean() + 2.074 * se], 0),
    })
stores.sort(key=lambda x: x["profit"])


def between(col):
    """How much stores really differ: the spread of their 24-month averages against the spread that month-to-month
    noise alone would give. The share is the intraclass correlation of a month; F is about 1 when stores do not differ."""
    g = m.groupby("store_id")[col]
    within, means = g.var().mean(), g.mean()
    f = 24 * means.var() / within
    signal = max(0.0, means.var() - within / 24)
    y = m.pivot_table(index="store_id", columns="year", values=col, aggfunc="mean")
    return {"sd": r(means.std(), 0), "noise_sd": r(np.sqrt(within / 24), 0), "share": r(signal / (signal + within) * 100), "f": r(f, 2),
            "repeat_r": r(np.corrcoef(y[2023], y[2024])[0, 1], 2)}


spread = {c: between(c) for c in ("revenue", "rent", "staffing", "profit")}
assert spread["revenue"]["f"] < 1.36, "95th percentile of F(59, 1380) is about 1.33: stores would differ in revenue"

avg = m.groupby("store_id")[["revenue", "rent", "staffing", "profit"]].mean()
avg["fixed"] = avg["rent"] + avg["staffing"]
fixed = slope_ci(avg["fixed"], avg["profit"])
rent_revenue = slope_ci(avg["rent"], avg["revenue"])
staff_revenue = slope_ci(avg["staffing"], avg["revenue"])
drivers = {
    "fixed_slope": r(fixed["slope"], 2), "fixed_intercept": r(fixed["intercept"], 0), "fixed_slope_ci": ci_round(fixed["ci"], 2), "fixed_r2": r(fixed["r"] ** 2 * 100, 0),
    "rent_revenue_r": r(rent_revenue["r"], 2), "rent_revenue_r_ci": ci_round(rent_revenue["r_ci"], 2),
    "staff_revenue_r": r(staff_revenue["r"], 2), "staff_revenue_r_ci": ci_round(staff_revenue["r_ci"], 2),
    "sd_rent": r(avg["rent"].std(), 0), "sd_staffing": r(avg["staffing"].std(), 0),
}

# Where the differences in profit come from, exactly: profit is what is left of sales, less rent, less staffing, so its
# variance splits into the covariance of each part with profit. Unlike r squared, this adds up to 100%.
parts = m.groupby("store_id")[["left", "rent", "staffing", "profit"]].mean()
split = {k: r(sign * parts[k].cov(parts["profit"]) / parts["profit"].var() * 100) for k, sign in (("left", 1), ("rent", -1), ("staffing", -1))}
assert abs(sum(split.values()) - 100) < 0.2, split
quarter_average = [{"quarter": q, "profit": r(x, 0)} for q, x in m.groupby("quarter")["profit"].mean().items()]
assert len(quarter_average) == 8

quarters = []
for k, idx in enumerate(np.array_split(avg.sort_values("fixed").index, 4)):
    g = m[m["store_id"].isin(idx)]
    quarters.append({"group": ["Lowest cost", "Second", "Third", "Highest cost"][k], **totals(g), "ci": margin_ci(g), "fixed": r(avg.loc[idx, "fixed"].mean(), 0)})

# What a new site can afford: average sales, less goods and rewards, leaves this much for rent and staffing.
t = m[MONEY].sum()
left = 1 - (t["cogs"] + t["redemption"]) / t["revenue"]
site = {
    "revenue": r(t["revenue"] / len(m), 0), "left_pct": r(left * 100, 1), "contribution": r(t["revenue"] / len(m) * left, 0),
    "month_sd": r(np.sqrt(m.groupby("store_id")["revenue"].var().mean()), 0),
    "ceiling_20": r(t["revenue"] / len(m) * (left - 0.20), 0), "ceiling_0": r(t["revenue"] / len(m) * left, 0),
    "over_20": int((avg["fixed"] > t["revenue"] / len(m) * (left - 0.20)).sum()),
}

# How far a store's profit moves around its own average: the spread of single months. The calculator's range uses it, so
# check that it describes these stores: the months with a loss it predicts, and the spread of yearly averages.
profit_sd = float(np.sqrt(m.groupby("store_id")["profit"].var().mean()))
predicted = np.mean([0.5 * (1 + math.erf(-x / profit_sd / math.sqrt(2))) for x in avg["profit"]]) * 100
yearly = m.pivot_table(index="store_id", columns="year", values="profit", aggfunc="mean")
site.update({"profit_sd": r(profit_sd, 0), "loss_months_predicted": r(predicted), "year_sd": r((yearly[2024] - yearly[2023]).std() / math.sqrt(2), 0), "year_sd_expected": r(profit_sd / math.sqrt(12), 0)})
assert abs(predicted - estate["loss_months_pct"]) < 1, predicted
assert abs(site["year_sd"] / site["year_sd_expected"] - 1) < 0.1, site

# Bringing the stores with the highest staffing cost down to the median, all else equal.
med = avg["staffing"].median()
high = avg[avg["staffing"] >= avg["staffing"].quantile(0.75)]
staffing_gap = {"median": r(med, 0), "stores": len(high), "saving_year": r((high["staffing"] - med).sum() * 12, 0), "revenue_high": r(high["revenue"].mean(), 0),
                "revenue_other": r(avg.drop(high.index)["revenue"].mean(), 0)}

changes = np.array([s["change"] for s in stores], float)
clear = [s["store"] for s in stores if s["change_ci"][0] > 0 or s["change_ci"][1] < 0]
year_change = {"clear": clear, "expected_by_chance": 3, "best": sorted(stores, key=lambda s: -s["change"])[:3], "worst": sorted(stores, key=lambda s: s["change"])[:3]}

status_months = [{"status": s, "months": int(m["status"].eq(s).sum())} for s in STATUS]
labels = {"differ": int((m["status"] != m["profitability_status"]).sum()), "rows": len(m)}
review = [s for s in stores if s["ci"][0] <= 0]

# What the decision and the store reviews are worth. A site at London's average costs against one at the 20% limit, both at
# average sales; and the three stores to review, if their rent and staffing came down to the estate's average.
worst = m[m["store_name"].str.replace("Sunrise Coffee ", "").isin([s["store"] for s in review])]
extra = worst.assign(extra=worst["rent"] + worst["staffing"] - m["rent"].mean() - m["staffing"].mean()).groupby("month_id")["extra"].sum() * 12
london_fixed = (london["rent"] + london["staffing"]).mean()
actions = {"london_fixed": r(london_fixed, 0), "london_profit": r(site["contribution"] - london_fixed, 0), "limit_profit": r(site["contribution"] - site["ceiling_20"], 0),
           "review_year": r(extra.mean(), 0), "review_ci": ci_round(mean_ci(extra), 0)}
actions["site_year"] = r((actions["limit_profit"] - actions["london_profit"]) * 12, 0)
assert actions["review_ci"][0] < actions["review_year"] < actions["review_ci"][1]

write("stores.json", {
    "estate": estate, "by_year": by_year, "by_format": by_format, "regions": regions, "london_rest": london_rest, "stores": stores, "spread": spread,
    "drivers": drivers, "split": split, "quarter_average": quarter_average, "quarters": quarters, "site": site, "staffing_gap": staffing_gap, "year_change": year_change,
    "status_months": status_months, "labels": labels, "review": [s["store"] for s in review], "actions": actions,
})
if __name__ == "__main__":
    for k, v in (("estate", estate), ("years", by_year), ("formats", by_format), ("london", london_rest), ("spread", spread), ("drivers", drivers), ("split", split), ("actions", actions), ("quarters", quarters),
                 ("site", site), ("staffing", staffing_gap), ("clear", clear), ("best", [(s["store"], s["change"], s["change_ci"]) for s in year_change["best"]]),
                 ("worst", [(s["store"], s["change"], s["change_ci"]) for s in year_change["worst"]]), ("status", status_months), ("labels", labels),
                 ("review", [(s["store"], s["region"], s["margin"], s["profit"], s["ci"], s["loss_months"], s["rent"], s["staffing"], s["state"]) for s in review])):
        print(k, v)
    for x in regions:
        print(x["region"], x["stores"], x["margin"], x["ci"], x["rent"], x["staffing"], x["revenue"], x["loss"], x["months"])
