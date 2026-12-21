"""The elective backlog and who recovered."""
from common import NORDIC_DE, eu, load, r, uk, write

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
    "beveridge_2024": [{"country": k, "vs_2019": r(v, 2)} for k, v in bev.items()],
    "uk_eu_by_year": [{"year": int(y), "uk": r(uk_y[y]), "eu": r(eu_y[y]), "uk_vs_2019": r(uk_vs[y], 2), "eu_vs_2019": r(eu_vs[y], 2), "uk_to_eu": r(uk_y[y] / eu_y[y], 2)}
                      for y in by_year.index],
})
