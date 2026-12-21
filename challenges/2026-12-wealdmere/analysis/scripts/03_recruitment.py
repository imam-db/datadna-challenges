"""Area 3: which recruitment channels should we invest in? Writes analysis/outputs/recruitment.json."""
from common import load, r, write

t = load()
rec = t["rec"].merge(t["job"][["job_id", "job_family"]], on="job_id").merge(t["loc"][["location_id", "site_type"]], on="location_id")
filled = rec[rec["status"].isin(["Filled", "Offer Accepted"])]
print(rec["status"].value_counts())

# Median time to fill by job family (all filled requisitions, Internal included), and external only.
ttf = filled.groupby("job_family")["days_to_fill"].agg(["size", "median", "mean"]).sort_values("median")
ext = filled[filled["recruitment_source"].ne("Internal")]
ttf_ext = ext.groupby("job_family")["days_to_fill"].median()
print(ttf.round(1), "\nexternal only:\n", ttf_ext)
print("company median", filled["days_to_fill"].median(), "external", ext["days_to_fill"].median())

# Offer acceptance and funnel by source (all requisitions that made offers).
src = rec.groupby("recruitment_source")[["applications", "screened", "interviewed", "offers", "offers_accepted"]].sum()
src["acceptance_pct"] = src["offers_accepted"] / src["offers"] * 100
src["median_days_to_fill"] = filled.groupby("recruitment_source")["days_to_fill"].median()
src["filled"] = filled.groupby("recruitment_source").size()
src = src.sort_values("acceptance_pct", ascending=False)
print(src.round(1))

# Offer acceptance by source for stores only, to check the order holds within one site type.
st = rec[rec["site_type"].eq("Store")].groupby("recruitment_source")[["offers", "offers_accepted"]].sum()
print("stores:", (st["offers_accepted"] / st["offers"] * 100).round(1).to_dict())

write("recruitment.json", {
    "status": rec["status"].value_counts().to_dict(),
    "median_days_to_fill": float(filled["days_to_fill"].median()), "median_days_to_fill_external": float(ext["days_to_fill"].median()),
    "time_to_fill_by_family": [{"job_family": k, "filled": int(v["size"]), "median_days": float(v["median"]), "mean_days": r(v["mean"]),
                                "median_days_external": float(ttf_ext.get(k))} for k, v in ttf.iterrows()],
    "by_source": [{"source": k, "applications": int(v.applications), "screened": int(v.screened), "interviewed": int(v.interviewed),
                   "offers": int(v.offers), "offers_accepted": int(v.offers_accepted), "acceptance_pct": r(v.acceptance_pct),
                   "median_days_to_fill": float(v.median_days_to_fill), "filled": int(v.filled)} for k, v in src.iterrows()],
})
