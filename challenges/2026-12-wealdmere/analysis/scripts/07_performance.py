"""Who leaves: performance rating of voluntary leavers, and involuntary turnover. Run from challenges/2026-12-wealdmere/."""
import pandas as pd

from common import NON_STORE_COMPARISON, POST, PRE, load, r, write

t = load()
hc = t["hc"]
hc["inv_leaving"] = hc["leaving"] & hc["leaver_type"].eq("Involuntary")
hc["any_leaving"] = hc["leaving"]
hc["group"] = hc["site_type"].map(lambda s: "Stores" if s == "Store" else "Comparison sites" if s in NON_STORE_COMPARISON else "Head Office")
RATINGS = ["Not Yet Rated", "Developing", "Good", "Strong", "Outstanding"]
TOP = ["Strong", "Outstanding"]


def rate(df, by, col):
    g = df.groupby(by).agg(leavers=(col, "sum"), hc_rows=("headcount_flag", "sum"))
    g["pct"] = g["leavers"] / g["hc_rows"] * 12 * 100
    return g


# Ratings: the rating on the leaving row is the colleague's latest rating; 'Not Yet Rated' is the first year.
nyr = hc[hc["performance_rating"].eq("Not Yet Rated")]["tenure_months"]
assert nyr.max() < 18, nyr.max()
by_rating = rate(hc, "performance_rating", "vol_leaving").reindex(RATINGS)
print(by_rating.round(1))

w = hc[hc["period"].isin([PRE, POST]) & hc["group"].isin(["Stores", "Comparison sites"])].copy()
by_rating_period = rate(w, ["group", "performance_rating", "period"], "vol_leaving")["pct"].unstack()
print(by_rating_period.round(1))

w["top"] = w["performance_rating"].isin(TOP)
rated = w[w["performance_rating"].ne("Not Yet Rated")]
top_period = rate(rated, ["group", "top", "period"], "vol_leaving")
months = w.groupby("period")["month_end_date"].nunique()
regretted = []
for (g, p), d in rated.groupby(["group", "period"]):
    lv = d[d["vol_leaving"]]
    regretted.append({
        "group": g, "period": p,
        "top_leavers_per_year": r(lv["top"].sum() * 12 / months[p], 0),
        "top_share_of_rated_leavers_pct": r(lv["top"].mean() * 100),
        "top_share_of_rated_headcount_pct": r(d.loc[d["headcount_flag"], "top"].mean() * 100),
        "top_turnover_pct": r(top_period.loc[(g, True, p), "pct"]),
        "other_rated_turnover_pct": r(top_period.loc[(g, False, p), "pct"]),
    })
print(pd.DataFrame(regretted))

# Involuntary turnover, and whether dismissals rose when resignations fell.
inv_site = rate(hc, "site_type", "inv_leaving")
inv_period = rate(w, ["group", "period"], "inv_leaving")["pct"].unstack()
all_period = rate(w, ["group", "period"], "any_leaving")["pct"].unstack()
vol_period = rate(w, ["group", "period"], "vol_leaving")["pct"].unstack()
all_did = (all_period.loc["Stores", POST] - all_period.loc["Stores", PRE]) - (all_period.loc["Comparison sites", POST] - all_period.loc["Comparison sites", PRE])
print(inv_period.round(1), all_period.round(1), f"all-leaver difference-in-differences {all_did:.1f}", sep="\n")

inv = hc[hc["inv_leaving"]]
reasons = inv.groupby("leaver_reason").agg(
    leavers=("employee_id", "size"),
    stores=("site_type", lambda s: int((s == "Store").sum())),
    pre=("period", lambda s: int((s == PRE).sum())),
    post=("period", lambda s: int((s == POST).sum())),
).sort_values("leavers", ascending=False)
reasons_by_rating = pd.crosstab(inv["leaver_reason"], inv["performance_rating"]).reindex(columns=RATINGS, fill_value=0)
print(reasons, reasons_by_rating, sep="\n")

# Failed probation: hires from January 2024 to March 2026, so each had six months to complete probation.
e = t["emp"]
h = e[(e["hire_date"] >= "2024-01-01") & (e["hire_date"] <= "2026-03-31")].copy()
h["failed"] = h["leaver_reason"].eq("Failed Probation")
fp_source = h.groupby("recruitment_source").agg(hires=("failed", "size"), failed=("failed", "sum"))
fp_source["pct"] = fp_source["failed"] / fp_source["hires"] * 100
print(fp_source.round(1))

assert int(inv.shape[0]) == int(e["leaver_type"].eq("Involuntary").sum())
assert abs(inv_period.loc["Stores", POST] - inv_period.loc["Stores", PRE]) < 2, "dismissals moved more than expected; recheck the reset reading"

write("performance.json", {
    "vol_by_rating": [{"rating": k, "leavers": int(v.leavers), "turnover_pct": r(v.pct)} for k, v in by_rating.iterrows()],
    "vol_by_rating_period": [
        {"group": g, "rating": k, "pre": r(by_rating_period.loc[(g, k), PRE]), "post": r(by_rating_period.loc[(g, k), POST])}
        for g in ["Stores", "Comparison sites"] for k in RATINGS
    ],
    "regretted": regretted,
    "involuntary": {
        "leavers": int(inv.shape[0]),
        "voluntary_leavers": int(hc["vol_leaving"].sum()),
        "by_site_type": [{"site_type": k, "leavers": int(v.leavers), "turnover_pct": r(v.pct)} for k, v in inv_site.sort_values("pct", ascending=False).iterrows()],
        "by_period": [
            {"group": g, "kind": kind, "pre": r(tab.loc[g, PRE]), "post": r(tab.loc[g, POST])}
            for g in ["Stores", "Comparison sites"]
            for kind, tab in (("Voluntary", vol_period), ("Involuntary", inv_period), ("All leavers", all_period))
        ],
        "all_leaver_did_pp": r(all_did),
        "reasons": [{"reason": k, **{c: int(v[c]) for c in reasons.columns}} for k, v in reasons.iterrows()],
        "reasons_by_rating": [{"reason": k, **{c: int(v[c]) for c in RATINGS}} for k, v in reasons_by_rating.iterrows()],
        "failed_probation": {
            "hires": int(len(h)), "failed": int(h["failed"].sum()), "pct": r(h["failed"].mean() * 100),
            "by_source": [{"source": k, "hires": int(v.hires), "failed": int(v.failed), "pct": r(v.pct)} for k, v in fp_source.iterrows()],
        },
    },
})
