"""Does the loyalty programme bring extra sales? Adoption, member share, basket size, redemption cost and break-even."""
import numpy as np

from common import FORMATS, ci_round, load, r, slope_ci, write

t = load()
m, d = t["month"], t["daily"]

s = m.groupby("store_id").agg(
    store=("store_name", "first"), region=("region", "first"), format=("store_format", "first"), adoption=("loyalty_adoption_rate", "first"),
    revenue=("revenue", "mean"), profit=("profit", "mean"), redemption=("redemption", "mean"), member=("member_spend", "sum"), total=("revenue", "sum"),
)
s["member_share"] = s["member"] / s["total"]
ds = d.groupby("store_id").agg(rev=("revenue", "sum"), tx=("transactions", "sum"), loyal=("loyalty_transactions", "sum"))
s["basket"], s["loyal_share"] = ds["rev"] / ds["tx"], ds["loyal"] / ds["tx"]


def link(col, digits=2):
    """Change in col for 10 points more adoption, across the 60 stores."""
    x = slope_ci(s["adoption"] * 10, s[col])
    return {"per_10pt": r(x["slope"], digits), "intercept": r(x["intercept"], digits), "ci": ci_round(x["ci"], digits), "r": r(x["r"], 2), "r_ci": ci_round(x["r_ci"], 2)}


links = {"member_share": link("member_share", 4), "revenue": link("revenue", 0), "profit": link("profit", 0), "basket": link("basket", 3), "redemption": link("redemption", 0)}

# Inside one store: do days with more member transactions have bigger baskets?
d["ls"], d["atv"] = d["loyalty_transactions"] / d["transactions"], d["revenue"] / d["transactions"]
w = d[["ls", "atv"]] - d.groupby("store_id")[["ls", "atv"]].transform("mean")
within = slope_ci(w["ls"] * 10, w["atv"])

cost, member, revenue, profit = m["redemption"].sum(), m["member_spend"].sum(), m["revenue"].sum(), m["profit"].sum()
gross = 1 - m["cogs"].sum() / revenue
need = cost / gross
adoption_mean = (s["adoption"] * s["total"]).sum() / s["total"].sum()
# If extra sales grew in step with adoption, this rise per 10 points would just pay for the rewards.
need_per_10 = need / len(m) / adoption_mean / 10
programme = {
    "cost": r(cost, 0), "cost_store_month": r(cost / len(m), 0), "cost_pct_revenue": r(cost / revenue * 100, 1), "cost_pct_profit": r(cost / profit * 100, 1),
    "member_spend": r(member, 0), "member_share": r(member / revenue * 100, 1), "gross_margin": r(gross * 100, 1),
    "break_even_sales": r(need, 0), "break_even_member_pct": r(need / member * 100, 1), "break_even_revenue_pct": r(need / revenue * 100, 1),
    "need_per_10pt": r(need_per_10, 0), "net_contribution": r(member - cost, 0),
}

by_format = [{"format": f, "stores": int(g.shape[0]), "adoption": r(g["adoption"].mean() * 100), "member_share": r(g["member"].sum() / g["total"].sum() * 100)}
             for f, g in ((f, s[s["format"].eq(f)]) for f in FORMATS)]
by_region = sorted(({"region": k, "stores": len(g), "adoption": r(g["adoption"].mean() * 100), "min": r(g["adoption"].min() * 100), "max": r(g["adoption"].max() * 100)}
                    for k, g in s.groupby("region")), key=lambda x: -x["adoption"])
groups = []
for k, idx in enumerate(np.array_split(s.sort_values("adoption").index, 3)):
    g = s.loc[idx]
    groups.append({"group": ["Low adoption", "Middle", "High adoption"][k], "stores": len(g), "adoption": r(g["adoption"].mean() * 100), "revenue": r(g["revenue"].mean(), 0),
                   "ci": ci_round([g["revenue"].mean() - 2.093 * g["revenue"].std() / len(g) ** 0.5, g["revenue"].mean() + 2.093 * g["revenue"].std() / len(g) ** 0.5], 0),
                   "basket": r(g["basket"].mean(), 2), "profit": r(g["profit"].mean(), 0)})

# The two tables disagree on what the rewards cost: per member transaction in the daily table, flat in the monthly one.
daily_cost = slope_ci(s["adoption"] * 10, d.groupby("store_id")["redemption"].mean() * 30.4)
tables = {"daily_per_member_tx": r(d["redemption"].sum() / d["loyalty_transactions"].sum(), 2), "daily_r": r(daily_cost["r"], 2), "monthly_r": links["redemption"]["r"],
          "daily_month": r(d["redemption"].mean() * 30.4, 0)}

points = [{"store": x.store.replace("Sunrise Coffee ", ""), "adoption": r(x.adoption * 100), "member_share": r(x.member_share * 100), "revenue": r(x.revenue, 0), "basket": r(x.basket, 2),
           "profit": r(x.profit, 0), "format": x.format} for x in s.sort_values("adoption").itertuples()]
out = {"links": links, "within_basket": {"per_10pt": r(within["slope"], 3), "ci": ci_round(within["ci"], 3)}, "programme": programme, "by_format": by_format, "by_region": by_region,
       "groups": groups, "tables": tables, "points": points, "basket": r(d["revenue"].sum() / d["transactions"].sum(), 2)}
write("loyalty.json", out)
for k, v in out.items():
    if k != "points":
        print(k, v)
