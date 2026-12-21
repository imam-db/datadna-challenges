"""The elective backlog and who recovered."""
import pandas as pd

from common import NORDIC_DE, boot_ci, check_ci, ci_round, eu, fisher_ci, load, r, uk, write

t = load()
p = t["perf"]
W = "elective_wait_weeks"

by_year = p.groupby("year")[W].mean()
ratio = by_year[2021] / by_year[2019]
cy = p.groupby(["country_name", "who_region", "year"])[W].mean().unstack().reset_index()
cy["ratio"] = cy[2021] / cy[2019]
BAND = 0.3
cy["similar"] = (cy["ratio"] - ratio).abs() <= BAND
similar = int(cy["similar"].sum())
wp = cy["who_region"].eq("Western Pacific Region")
at_least_half = int((cy["ratio"] >= 1.5).sum())
print(f"overall 2021/2019 {ratio:.2f}; {similar} of 32 countries within ±{BAND}; {at_least_half} rose at least 1.5 times")
print("Western Pacific:", cy.loc[wp, "ratio"].round(2).tolist(), "others min", round(cy.loc[~wp, "ratio"].min(), 2))
assert cy.loc[wp, "ratio"].max() < 1.5 <= cy.loc[~wp, "ratio"].min(), "only the Western Pacific rose less than 1.5 times"
print(cy.sort_values("ratio")[["country_name", "who_region", 2019, 2021, "ratio"]].round(2).to_string(index=False))

base19 = p[p["year"].eq(2019)].groupby("country_name")[W].mean()
q = p[p["country_name"].isin(NORDIC_DE) & (p["year"] >= 2021)].groupby(["country_name", "date_id", "year_quarter"])[W].mean().reset_index()
q["vs_2019"] = q[W] / q["country_name"].map(base19)
h2_2022 = q[q["year_quarter"].isin(["2022 Q3", "2022 Q4"])].groupby("country_name")["vs_2019"].mean()
print("H2 2022 vs 2019:", h2_2022.round(3).to_dict())

uk_y, eu_y = uk(p).groupby("year")[W].mean(), eu(p).groupby("year")[W].mean()
uk_vs, eu_vs = uk_y / uk_y[2019], eu_y / eu_y[2019]
print("UK vs own 2019:", uk_vs.round(2).to_dict(), "UK/EU 2024:", round(uk_y[2024] / eu_y[2024], 2))

# Health system model: did it matter for the rise, or for the recovery? Medians of country ratios, with counts.
cy["model"] = cy["country_name"].map(t["country"].set_index("country_name")["healthcare_model"])
cy["r2024"] = cy[2024] / cy[2019]
models = cy.groupby("model").agg(countries=("country_name", "count"), rise=("ratio", "median"), now=("r2024", "median"),
                                 rise_min=("ratio", "min"), rise_max=("ratio", "max"), names=("country_name", lambda s: sorted(s))).sort_values("rise", ascending=False)
print(models.drop(columns="names").round(2))
bev = cy[cy["model"].eq("Beveridge")].set_index("country_name")["r2024"].sort_values()
print("Beveridge 2024 ÷ 2019:", bev.round(2).to_dict())
assert bev.idxmax() == "United Kingdom", "the UK is the slowest Beveridge system to recover"

# What explains who recovered? Each country's 2024 wait ÷ its 2019 wait against country-level measures.
w = t["work"]
rec = (cy.set_index("country_name")[2024] / cy.set_index("country_name")[2019]).rename("recovery")
measures = {
    "Vacancy rate, 2022–2024": w[w["survey_year"] >= 2022].groupby("country_name")["vacancy_rate_pct"].mean(),
    "Health spending per person": p.groupby("country_name")["health_spend_per_capita_usd"].mean(),
    "Burnout, 2022–2024": w[w["survey_year"] >= 2022].groupby("country_name")["burnout_index"].mean(),
    "Doctors per 1,000, 2024": w[w["survey_year"] == 2024].groupby("country_name")["doctors_per_1000"].mean(),
    "Beds per 1,000, 2024": p[p["year"] == 2024].groupby("country_name")["beds_per_1000"].mean(),
}
high = t["country"].set_index("country_name")["income_group"].eq("High income")
drivers = []
for name, m in measures.items():
    d = pd.concat([rec, m.rename("m")], axis=1)
    hi = d[high.reindex(d.index)]
    hi_no_uk = hi.drop("United Kingdom")
    cuts = {"all": d, "all_no_uk": d.drop("United Kingdom"), "high": hi, "high_no_uk": hi_no_uk}
    row = {"measure": name, "all_rank": r(d["recovery"].corr(d["m"], method="spearman"), 2)}
    for key, x in cuts.items():
        rv = x["recovery"].corr(x["m"])
        row[key], row[f"{key}_ci"], row[f"{key}_n"] = r(rv, 2), ci_round(fisher_ci(rv, len(x)), 2), int(len(x))
    drivers.append(row)
print(pd.DataFrame(drivers).to_string(index=False))
# UK wait ÷ EU wait in 2024, 95% interval resampling regions within the UK and within the EU.
p24 = p[p["year"].eq(2024)]
uk_eu_ci = boot_ci([uk(p24), eu(p24)], "system_code", lambda a, b: a[W].mean() / b[W].mean())
check_ci(uk_eu_ci, uk_y[2024] / eu_y[2024], "UK ÷ EU wait 2024")
print("UK ÷ EU wait 2024, 95% CI", [round(x, 2) for x in uk_eu_ci])
vac = measures["Vacancy rate, 2022–2024"]
scatter = [{"country": c, "vacancy": r(vac[c], 2), "recovery": r(rec[c], 2), "high_income": bool(high[c])} for c in sorted(rec.index)]
dv = next(x for x in drivers if x["measure"].startswith("Vacancy"))
assert abs(dv["high_no_uk"]) < 0.3 and abs(dv["all_no_uk"]) < 0.3, "without the UK, vacancies do not line up with recovery"
assert all(abs(x["all_no_uk"]) < 0.4 for x in drivers), "no measure explains recovery without the UK"

assert (h2_2022 < 1.15).all(), "Nordic countries and Germany close to 2019 by the second half of 2022"
assert uk_vs[2023] > uk_vs[2022] > uk_vs[2021], "UK waits kept rising after 2021"
assert uk_y[2024] > eu_y[2024]

write("electives.json", {
    "by_year": [{"year": int(y), "wait": r(v, 2)} for y, v in by_year.items()],
    "ratio_2021_2019": r(ratio, 2), "similar_band": BAND, "similar_count": similar, "countries": 32, "at_least_1_5": at_least_half,
    "western_pacific_range": [r(cy.loc[wp, "ratio"].min(), 2), r(cy.loc[wp, "ratio"].max(), 2)], "others_range": [r(cy.loc[~wp, "ratio"].min(), 2), r(cy.loc[~wp, "ratio"].max(), 2)],
    "by_country": [{"country": x.country_name, "who_region": x.who_region, "w2019": r(x[2019]), "w2021": r(x[2021]), "ratio": r(x.ratio, 2), "similar": bool(x.similar)}
                   for _, x in cy.sort_values("ratio").iterrows()],
    "nordic_de_quarters": [{"country": x.country_name, "quarter": x.year_quarter, "wait": r(x[W]), "vs_2019": r(x.vs_2019, 3)}
                           for _, x in q.sort_values(["country_name", "date_id"]).iterrows()],
    "nordic_de_h2_2022": [{"country": k, "vs_2019": r(v, 3)} for k, v in h2_2022.sort_values().items()],
    "by_model": [{"model": k, "countries": int(v.countries), "rise": r(v.rise, 2), "now": r(v.now, 2), "rise_min": r(v.rise_min, 2), "rise_max": r(v.rise_max, 2), "names": v.names}
                 for k, v in models.iterrows()],
    "drivers": drivers,
    "uk_to_eu_2024_ci": ci_round(uk_eu_ci, 2),
    "drivers_scatter": scatter,
    "beveridge_2024": [{"country": k, "vs_2019": r(v, 2)} for k, v in bev.items()],
    "uk_eu_by_year": [{"year": int(y), "uk": r(uk_y[y]), "eu": r(eu_y[y]), "uk_vs_2019": r(uk_vs[y], 2), "eu_vs_2019": r(eu_vs[y], 2), "uk_to_eu": r(uk_y[y] / eu_y[y], 2)}
                      for y in by_year.index],
})
