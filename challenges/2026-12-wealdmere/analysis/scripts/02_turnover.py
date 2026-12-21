"""Area 2: where are we losing people? Writes analysis/outputs/turnover.json."""
import numpy as np
import pandas as pd

from common import NON_STORE_COMPARISON, POST, PRE, ci_round, load, r, turnover, wilson_ci, write

t = load()
hc, emp = t["hc"], t["emp"]

# Company voluntary turnover: whole window, each calendar year, last 12 months.
overall = hc["vol_leaving"].sum() / hc["headcount_flag"].sum() * 1200
last12 = hc[hc["month_end_date"] > pd.Timestamp("2025-09-30")]
last12_rate = last12["vol_leaving"].sum() / last12["headcount_flag"].sum() * 1200
all_leavers_last12 = last12["leaving"].sum() / last12["headcount_flag"].sum() * 1200
print(f"voluntary turnover, whole window {overall:.1f}%, last 12 months {last12_rate:.1f}% (all leavers {all_leavers_last12:.1f}%)")
headcount_sep26 = int(hc.loc[hc["month_end_date"].eq(pd.Timestamp("2026-09-30")), "headcount_flag"].sum())
# Check: month-end headcount equals colleagues in post on that day from dim_employee.
in_post = ((emp["hire_date"] <= "2026-09-30") & (emp["termination_date"].isna() | (emp["termination_date"] > "2026-09-30"))).sum()
assert headcount_sep26 == in_post, (headcount_sep26, in_post)
print("headcount 30 Sep 2026:", headcount_sep26)
# Month-end headcount by site type (counted per month, never summed across months).
hc_month = hc[hc["headcount_flag"]].groupby(["month_end_date", "site_type"]).size().unstack(fill_value=0)
assert int(hc_month.loc[pd.Timestamp("2026-09-30")].sum()) == headcount_sep26

# Length of service at exit, voluntary leavers in the window.
vl = emp[emp["leaver_type"].eq("Voluntary")].copy()
vl["days"] = (vl["termination_date"] - vl["hire_date"]).dt.days
bands = [(-1, 90, "Under 3 months"), (90, 182, "3-6 months"), (182, 365, "6-12 months"), (365, 730, "1-2 years"), (730, 1825, "2-5 years"), (1825, 10**6, "5 years or more")]
vl["band"] = pd.cut(vl["days"], [b[0] for b in bands] + [bands[-1][1]], labels=[b[2] for b in bands])
tenure = vl["band"].value_counts().reindex([b[2] for b in bands])
first_year_share = (vl["days"] < 365).mean() * 100
print(tenure, f"\nfirst-year share of voluntary leavers {first_year_share:.1f}% (n={len(vl)})")
# by site group
loc_type = t["loc"].set_index("location_id")["site_type"]
vl["site_type"] = vl["employee_id"].map(hc[hc["leaving"]].set_index("employee_id")["site_type"])
fy_by_type = vl.groupby("site_type")["days"].apply(lambda d: (d < 365).mean() * 100)
print(fy_by_type.round(1))

# First-year resignations by recruitment source: hires 1 Jan 2024 to 30 Sep 2025, each with a full first year.
coh = emp[(emp["hire_date"] >= "2024-01-01") & (emp["hire_date"] <= "2025-09-30")].copy()
coh["fy_resign"] = coh["leaver_type"].eq("Voluntary") & ((coh["termination_date"] - coh["hire_date"]).dt.days < 365)
src = coh.groupby("recruitment_source").agg(hires=("employee_id", "size"), resigned=("fy_resign", "sum"))
src["rate_pct"] = src["resigned"] / src["hires"] * 100
src = src.sort_values("rate_pct")
print(src.round(1), f"\ncohort {len(coh)} hires, overall {coh['fy_resign'].mean() * 100:.1f}%")
# Same, store hires only (site of the first monthly row), to check the source gap is not a site-mix effect.
first_site = hc.sort_values("month_end_date").drop_duplicates("employee_id").set_index("employee_id")["site_type"]
coh["first_site"] = coh["employee_id"].map(first_site)
src_store = coh[coh["first_site"].eq("Store")].groupby("recruitment_source")["fy_resign"].agg(["size", "mean"])
print("store hires only:\n", (src_store.assign(mean=src_store["mean"] * 100)).round(1))

# Voluntary turnover by age band (age band on the monthly row), whole window and pre/post for stores.
age = turnover(hc, ["age_band"]).reset_index()
print(age[["age_band", "leavers", "avg_headcount", "turnover_pct"]].round(1))
age_type = turnover(hc, ["age_band", "site_type"])["turnover_pct"].unstack().round(1)
print(age_type)

# The reset and early leavers: first-year turnover (monthly rows with under 12 months' service) and turnover by
# age band, Pre-Reset against Post-Reset, stores against the comparison sites.
hc["group"] = np.where(hc["site_type"].eq("Store"), "Stores", np.where(hc["site_type"].isin(NON_STORE_COMPARISON), "Comparison sites", "Head Office"))
pp = hc[hc["period"].isin([PRE, POST]) & hc["group"].ne("Head Office")]
pp = pp.assign(service=np.where(pp["tenure_months"] < 12, "First year", "One year or more"))
by_service = turnover(pp, ["group", "service", "period"])["turnover_pct"].unstack()
age_period = turnover(pp, ["group", "age_band", "period"])["turnover_pct"].unstack()
src_period = turnover(pp[pp["group"].eq("Stores") & pp["service"].eq("First year")], ["recruitment_source", "period"])
print(by_service.round(1), age_period.round(1), src_period["turnover_pct"].unstack().round(1), sep="\n")

# Voluntary turnover by site type, last 12 months.
last12_type = turnover(last12, ["site_type"]).reset_index()

write("turnover.json", {
    "headcount_sep_2026": headcount_sep26,
    "vol_turnover_window_pct": r(overall), "vol_turnover_last12_pct": r(last12_rate), "all_turnover_last12_pct": r(all_leavers_last12),
    "voluntary_leavers": int(len(vl)), "first_year_share_pct": r(first_year_share),
    "tenure_at_exit": [{"band": k, "leavers": int(v)} for k, v in tenure.items()],
    "first_year_share_by_site_type": {k: r(v) for k, v in fy_by_type.items()},
    "first_year_by_source": [{"source": k, "hires": int(v.hires), "resigned": int(v.resigned), "rate_pct": r(v.rate_pct), "ci": ci_round([x * 100 for x in wilson_ci(int(v.resigned), int(v.hires))])} for k, v in src.iterrows()],
    "first_year_cohort": {"hires": int(len(coh)), "rate_pct": r(coh["fy_resign"].mean() * 100), "from": "2024-01-01", "to": "2025-09-30"},
    "first_year_by_source_stores": {k: {"hires": int(v["size"]), "rate_pct": r(v["mean"] * 100)} for k, v in src_store.iterrows()},
    "by_age_band": [{"age_band": x.age_band, "leavers": int(x.leavers), "avg_headcount": r(x.avg_headcount), "turnover_pct": r(x.turnover_pct)} for x in age.itertuples()],
    "by_service_period": [{"group": k[0], "service": k[1], "pre": r(v[PRE]), "post": r(v[POST])} for k, v in by_service.iterrows()],
    "by_age_period": [{"group": k[0], "age_band": k[1], "pre": r(v[PRE]), "post": r(v[POST])} for k, v in age_period.iterrows()],
    "store_first_year_by_source_period": [{"source": k, "pre": r(v[PRE]), "post": r(v[POST]),
                                           "hc_rows_post": int(src_period.loc[(k, POST), "hc_rows"])} for k, v in src_period["turnover_pct"].unstack().iterrows()],
    "headcount_monthly": [{"month": m.strftime("%Y-%m"), **{k: int(v) for k, v in row.items()}} for m, row in hc_month.iterrows()],
    "by_site_type_last12": [{"site_type": x.site_type, "leavers": int(x.leavers), "avg_headcount": r(x.avg_headcount), "turnover_pct": r(x.turnover_pct)} for x in last12_type.itertuples()],
})
