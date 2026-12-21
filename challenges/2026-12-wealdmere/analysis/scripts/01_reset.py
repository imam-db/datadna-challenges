"""Area 1: did the Store Rota and Pay Reset work? Writes analysis/outputs/reset.json."""
import numpy as np
import pandas as pd

from common import NON_STORE_COMPARISON, POST, PRE, boot_ci, check_ci, ci_round, load, r, turnover, write

t = load()
hc = t["hc"]


def group_of(site_type):
    return np.where(site_type.eq("Store"), "Stores", np.where(site_type.isin(NON_STORE_COMPARISON), "Comparison sites", "Head Office"))


hc["group"] = group_of(hc["site_type"])
pp = hc[hc["period"].isin([PRE, POST])]

# Turnover by site type and period; stores against the sites that did not take part.
by_type = turnover(pp, ["site_type", "period"]).reset_index()
by_group = turnover(pp, ["group", "period"])["turnover_pct"].unstack()
store_change = by_group.loc["Stores", POST] - by_group.loc["Stores", PRE]
cmp_change = by_group.loc["Comparison sites", POST] - by_group.loc["Comparison sites", PRE]
print(by_group.round(1))
print(f"store change {store_change:.1f} pp, comparison {cmp_change:.1f} pp, difference-in-differences {store_change - cmp_change:.1f} pp")

# The reset in people: resignations a year it is worth, at the stores' Post-Reset headcount.
tv_group = turnover(pp, ["group", "period"])
store_hc_post = tv_group.loc[("Stores", POST), "avg_headcount"]
store_leavers_post_yr = tv_group.loc[("Stores", POST), "leavers"] / tv_group.loc[("Stores", POST), "months"] * 12
expected_rate = by_group.loc["Stores", PRE] + cmp_change  # stores' old rate, moved as the comparison sites moved
expected_leavers_yr = expected_rate / 100 * store_hc_post
avoided_yr = expected_leavers_yr - store_leavers_post_yr
assert abs(avoided_yr - (-(store_change - cmp_change)) / 100 * store_hc_post) < 1

# 95% interval for the reset effect: resample whole sites, stores and comparison sites each on their own.
def change(x):
    tv = turnover(x, ["period"])["turnover_pct"]
    return tv[POST] - tv[PRE]


did_ci = boot_ci([pp[pp["group"].eq("Stores")], pp[pp["group"].eq("Comparison sites")]], "location_id", lambda a, b: change(a) - change(b))
check_ci(did_ci, store_change - cmp_change, "difference in differences")
print(f"difference in differences {store_change - cmp_change:.1f} pp, 95% CI {did_ci[0]:.1f} to {did_ci[1]:.1f}")
print(f"store resignations a year: {store_leavers_post_yr:.0f} actual against {expected_leavers_yr:.0f} expected, {avoided_yr:.0f} avoided")

# Requisitions opened a month, by site type, Pre-Reset against Post-Reset (by month of opening).
rec = t["rec"].merge(t["loc"][["location_id", "site_type"]], on="location_id")
rec["period"] = (rec["opened_date"] + pd.offsets.MonthEnd(0)).map(t["periods"])
months_in = pp.groupby("period")["month_end_date"].nunique()
req = rec[rec["period"].isin([PRE, POST])].groupby(["site_type", "period"]).size().unstack() / months_in
print(req.round(1))

# Monthly series per group: the month's annualised rate and a rolling 3-month rate.
monthly = turnover(hc, ["group", "month_end_date"])[["leavers", "hc_rows"]].reset_index()
series = []
for g, d in monthly.groupby("group"):
    d = d.sort_values("month_end_date")
    roll = d["leavers"].rolling(3).sum() / d["hc_rows"].rolling(3).sum() * 12 * 100
    for (_, row), v in zip(d.iterrows(), roll):
        series.append({"group": g, "month": row["month_end_date"].strftime("%Y-%m"),
                       "turnover_pct": r(row["leavers"] / row["hc_rows"] * 1200), "rolling3_pct": r(v)})

# Store by store.
stores = pp[pp["site_type"].eq("Store")]
ps = turnover(stores, ["site_name", "period"])[["turnover_pct", "avg_headcount", "leavers"]].unstack()
per_store = pd.DataFrame({
    "pre": ps[("turnover_pct", PRE)], "post": ps[("turnover_pct", POST)],
    "headcount": ps[("avg_headcount", POST)], "leavers_pre": ps[("leavers", PRE)], "leavers_post": ps[("leavers", POST)],
}).dropna()
per_store["change"] = per_store["post"] - per_store["pre"]
loc_by_name = t["loc"].set_index("site_name")
per_store["format"] = per_store.index.map(loc_by_name["store_format"])
per_store["region"] = per_store.index.map(loc_by_name["region"])
print(f"stores: {len(per_store)}, fell in {int((per_store['change'] < 0).sum())}; change min {per_store['change'].min():.1f}, "
      f"median {per_store['change'].median():.1f}, max {per_store['change'].max():.1f}")
print(per_store.groupby("format")["change"].describe().round(1))
pre_change_corr = per_store["pre"].corr(per_store["change"])
print(f"correlation of a store's Pre-Reset turnover with its change: {pre_change_corr:.2f}")
print(per_store.sort_values("change").head(3).round(1))
print(per_store.sort_values("change").tail(3).round(1))

# Leaving reasons, voluntary leavers, pre against post: counts, shares and annual rate per 100 colleagues.
def reason_rates(df):
    n = df[df["vol_leaving"]].groupby(["period", "leaver_reason"]).size().unstack(0).fillna(0)
    rows = df.groupby("period")["headcount_flag"].sum()
    return n, n / n.sum() * 100, n / rows * 12 * 100


reasons, reasons_pct, reasons_rate = reason_rates(stores)
_, _, cmp_rate = reason_rates(pp[pp["group"].eq("Comparison sites")])
print(pd.concat([reasons, reasons_pct.round(1), reasons_rate.round(1), cmp_rate.round(1)], axis=1, keys=["n", "share", "rate", "cmp_rate"]))

# eNPS by group and wave.
s = t["svy"]


def enps(x):
    return (x.ge(9).mean() - x.le(6).mean()) * 100


waves = ["October 2024", "October 2025", "June 2026"]
by_wave_group = s.groupby(["survey_group", "survey_wave"]).agg(n=("enps_score", "size"), enps=("enps_score", enps)).reset_index()
print(by_wave_group.pivot(index="survey_group", columns="survey_wave", values="enps")[waves].round(1))
qs = ["q_rota_hours", "q_fair_pay", "q_career", "q_manager", "q_wellbeing"]
q_group = s.assign(g=np.where(s["survey_group"].eq("Store"), "Store", "Other sites")).groupby(["g", "survey_wave"])[qs].mean()
print(q_group.round(2))

# Store eNPS against voluntary turnover in the six months after the wave closed.
loc = t["loc"].set_index("location_id")
site_wave = s.groupby(["location_id", "survey_wave"]).agg(n=("enps_score", "size"), enps=("enps_score", enps), close=("wave_close_date", "max")).reset_index()
small = int((site_wave["n"] < 10).sum())
site_wave = site_wave[(site_wave["n"] >= 10) & site_wave["location_id"].map(loc["site_type"]).eq("Store")]
rows = []
for _, w in site_wave.iterrows():
    months = pd.date_range(w["close"] + pd.offsets.MonthEnd(1), periods=6, freq="ME")
    d = hc[hc["location_id"].eq(w["location_id"]) & hc["month_end_date"].isin(months)]
    if d["headcount_flag"].sum() == 0:
        continue
    rows.append({"site": loc.loc[w["location_id"], "site_name"], "wave": w["survey_wave"], "responses": int(w["n"]), "enps": r(w["enps"]),
                 "months_after": int(d["month_end_date"].nunique()),
                 "turnover_next6_pct": r(d["vol_leaving"].sum() / d["headcount_flag"].sum() * 1200)})
ev = pd.DataFrame(rows)
corr = {}
for wv, d in ev.groupby("wave"):
    corr[wv] = {"stores": int(len(d)), "months_after": int(d["months_after"].max()),
                "pearson_r": r(d["enps"].corr(d["turnover_next6_pct"]), 2),
                "spearman_r": r(d["enps"].corr(d["turnover_next6_pct"], method="spearman"), 2),
                "pearson_ci": ci_round(boot_ci(d, "site", lambda x: x["enps"].corr(x["turnover_next6_pct"])), 2)}
print(corr, "site-waves under 10 responses:", small)

write("reset.json", {
    "by_site_type": [{"site_type": x.site_type, "period": x.period, "leavers": int(x.leavers), "avg_headcount": r(x.avg_headcount),
                      "turnover_pct": r(x.turnover_pct)} for x in by_type.itertuples()],
    "by_group": {g: {p: r(by_group.loc[g, p]) for p in (PRE, POST)} for g in by_group.index},
    "store_change_pp": r(store_change), "comparison_change_pp": r(cmp_change), "did_pp": r(store_change - cmp_change), "did_ci": ci_round(did_ci),
    "monthly": series,
    "value": {"store_avg_headcount_post": r(store_hc_post), "store_leavers_post_per_year": r(store_leavers_post_yr, 0),
              "expected_leavers_per_year": r(expected_leavers_yr, 0), "avoided_per_year": r(avoided_yr, 0), "avoided_ci": sorted(round(-x / 100 * store_hc_post) for x in did_ci), "expected_rate_pct": r(expected_rate)},
    "requisitions_per_month": [{"site_type": k, "pre": r(v[PRE]), "post": r(v[POST]), "change_pct": r((v[POST] / v[PRE] - 1) * 100)} for k, v in req.iterrows()],
    "per_store": [{"site": k, "format": v["format"], "region": v["region"], "pre": r(v["pre"]), "post": r(v["post"]), "change": r(v["change"]),
                   "headcount": r(v["headcount"]), "leavers_pre": int(v["leavers_pre"]), "leavers_post": int(v["leavers_post"])}
                  for k, v in per_store.sort_values("change").iterrows()],
    "store_pre_change_corr": r(pre_change_corr, 2),
    "store_reasons": [{"reason": k, "pre_n": int(reasons.loc[k, PRE]), "post_n": int(reasons.loc[k, POST]),
                       "pre_share": r(reasons_pct.loc[k, PRE]), "post_share": r(reasons_pct.loc[k, POST]),
                       "pre_rate": r(reasons_rate.loc[k, PRE]), "post_rate": r(reasons_rate.loc[k, POST]),
                       "cmp_pre_rate": r(cmp_rate.loc[k, PRE]) if k in cmp_rate.index else 0.0,
                       "cmp_post_rate": r(cmp_rate.loc[k, POST]) if k in cmp_rate.index else 0.0}
                      for k in reasons.index],
    "enps_by_group": [{"group": x.survey_group, "wave": x.survey_wave, "responses": int(x.n), "enps": r(x.enps)} for x in by_wave_group.itertuples()],
    "questions": [{"group": k[0], "wave": k[1], **{q: r(v[q], 2) for q in qs}} for k, v in q_group.iterrows()],
    "store_enps_vs_turnover": ev.to_dict("records"), "store_enps_corr": corr, "site_waves_under_10": small,
})
