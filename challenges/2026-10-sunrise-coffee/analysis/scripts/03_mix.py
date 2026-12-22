"""What the stores sell: four revenue streams over time and by format, and margins of the product catalogue."""
import numpy as np

from common import FORMATS, STREAMS, boot_ci, ci_round, load, r, slope_ci, write

t = load()
d, p = t["daily"], t["product"]
d["period"] = d["year"].astype(str) + " Q" + d["quarter"].astype(str)
d["month"] = d["full_date"].str[:7]
COLS = [*STREAMS, "revenue"]


def shares(df):
    x = df[COLS].sum()
    return {k: r(x[k] / x["revenue"] * 100) for k in STREAMS}


total = shares(d)
assert abs(sum(total.values()) - 100) < 0.2
quarters = [{"quarter": q, "rows": len(g), **shares(g)} for q, g in d.groupby("period")]
by_format = [{"format": f, "rows": int(d["store_format"].eq(f).sum()), **shares(d[d["store_format"].eq(f)])} for f in FORMATS]

trend = []
monthly = d.groupby("month")[COLS].sum()
for k, label in STREAMS.items():
    x = slope_ci(np.arange(24) / 12, monthly[k] / monthly["revenue"] * 100)  # points of share a year
    y = {yr: shares(d[d["year"].eq(yr)])[k] for yr in (2023, 2024)}
    trend.append({"stream": label, "share": total[k], "ci": ci_round(boot_ci(d, "store_id", [k, "revenue"], lambda s, k=k: s[k] / s["revenue"] * 100)),
                  "y2023": y[2023], "y2024": y[2024], "per_year": r(x["slope"], 2), "per_year_ci": ci_round(x["ci"], 2)})

categories = []
for c, g in p.groupby("product_category"):
    categories.append({"category": c.replace("-", " "), "products": len(g), "margin": r(g["gross_margin_pct"].mean() * 100), "min": r(g["gross_margin_pct"].min() * 100), "max": r(g["gross_margin_pct"].max() * 100),
                       "price": r(g["unit_price_gbp"].mean(), 2), "profit_unit": r((g["unit_price_gbp"] - g["unit_cost_gbp"]).mean(), 2),
                       "top_seller_pct": r(d["product_category"].eq(c).mean() * 100), "catalogue_pct": r(len(g) / len(p) * 100)})
categories.sort(key=lambda x: -x["margin"])

# The recorded top seller says nothing about what sold: food's share of sales is the same whichever category topped the day.
food_when = {c.replace("-", " "): shares(g)["food"] for c, g in d.groupby("product_category")}
mince = t["product"].loc[t["product"]["product_name"].eq("Christmas Mince Pie"), "product_id"].iloc[0]
mp = d[d["product_id"].eq(mince)]
top_seller = {"food_when": food_when, "mince_pie_days": len(mp), "mince_pie_outside": int((~mp["month_number"].isin([11, 12])).sum())}

out = {"total": total, "quarters": quarters, "by_format": by_format, "trend": trend, "categories": categories, "top_seller": top_seller,
       "gross_margin_daily": r(d["gross_profit"].sum() / d["revenue"].sum() * 100)}
write("mix.json", out)
for k, v in out.items():
    print(k, v)
