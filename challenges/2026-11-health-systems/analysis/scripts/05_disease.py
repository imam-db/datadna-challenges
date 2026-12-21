"""Long-running disease trends: cardiovascular disease and diabetes by WHO region, cancer by income group."""
from common import load, r, slope, write

t = load()
p = t["perf"]
out = {}
for col, key in (("cardiovascular_prevalence_pct", "cvd"), ("diabetes_prevalence_pct", "diabetes")):
    yr = p.groupby(["who_region", "year"])[col].mean().unstack()
    rows = []
    for reg, s in yr.iterrows():
        rows.append({"who_region": reg, "countries": int(p.loc[p["who_region"].eq(reg), "country_name"].nunique()),
                     "y2018": r(s[2018], 2), "y2024": r(s[2024], 2), "slope": r(slope(s), 3), "endpoint": r((s[2024] - s[2018]) / 6, 3),
                     "years": [r(v, 2) for v in s.values]})
    out[key] = rows
    sl = [x["slope"] for x in rows]
    print(key, "slopes", min(sl), "to", max(sl))
    assert all(x > 0 for x in sl), f"{key} rises in every WHO region"

inc = p[p["income_group"].isin(["High income", "Low income"])].groupby(["income_group", "year"])["cancer_incidence_per_100k"].mean().unstack()
cancer = []
for grp, s in inc.iterrows():
    yoy = (s.pct_change() * 100).dropna()
    cancer.append({"income_group": grp, "y2018": r(s[2018]), "y2024": r(s[2024]), "slope": r(slope(s), 2),
                   "pct_a_year": r(((s[2024] / s[2018]) ** (1 / 6) - 1) * 100, 2), "years": [r(v) for v in s.values],
                   "falls_every_year": bool((yoy < 0).all()), "rises_every_year": bool((yoy > 0).all())})
    print(grp, cancer[-1]["y2018"], "→", cancer[-1]["y2024"], "slope", cancer[-1]["slope"], "a year", cancer[-1]["pct_a_year"], "%")
hi, lo = (next(x for x in cancer if x["income_group"] == g) for g in ("High income", "Low income"))
assert hi["slope"] > 0 > lo["slope"] and lo["falls_every_year"] and hi["rises_every_year"]

out["years"] = [int(y) for y in inc.columns]
out["cancer"] = cancer
write("disease.json", out)
