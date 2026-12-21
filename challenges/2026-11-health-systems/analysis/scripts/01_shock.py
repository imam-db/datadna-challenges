"""The pandemic shock in acute care: ICU occupancy, ED 4-hour performance, respiratory illness."""
from common import PHASES, load, r, write

t = load()
p = t["perf"]
METRICS = ["icu_occupancy_pct", "ed_4hr_pct", "respiratory_illness_pct", "excess_mortality_per_100k", "readmission_30d_pct", "avg_length_of_stay_days", "beds_per_1000"]

by_phase = p.groupby("pandemic_phase")[METRICS].mean().reindex(PHASES)
print(by_phase.round(2).T)

quarters = p.groupby(["date_id", "year_quarter", "pandemic_phase"])[["icu_occupancy_pct", "ed_4hr_pct", "respiratory_illness_pct"]].mean().reset_index().sort_values("date_id")
ed_low = quarters.loc[quarters["ed_4hr_pct"].idxmin()]
print("ED lowest quarter:", ed_low["year_quarter"], round(ed_low["ed_4hr_pct"], 1))

icu = p.groupby(["country_name", "who_region", "pandemic_phase"])["icu_occupancy_pct"].mean().unstack()[PHASES].reset_index()
icu["change"] = icu["Acute Pandemic"] - icu["Pre-Pandemic"]
icu["peak_phase"] = icu[PHASES].idxmax(axis=1)
icu = icu.sort_values("change")
print(icu.round(1).to_string(index=False))
icu_region = p.groupby(["who_region", "pandemic_phase"])["icu_occupancy_pct"].mean().unstack()[PHASES]

ed_region = p.groupby(["who_region", "pandemic_phase"])["ed_4hr_pct"].mean().unstack()[PHASES]
resp = by_phase["respiratory_illness_pct"]
pre, acute, post = resp["Pre-Pandemic"], resp["Acute Pandemic"], resp["Post-Pandemic"]
print(f"respiratory: acute {acute / pre - 1:+.1%} on pre-pandemic; post-pandemic {post - pre:+.2f} points")

# Checks on the reading in the findings.
assert by_phase.loc["Recovery", "ed_4hr_pct"] < by_phase.loc["Acute Pandemic", "ed_4hr_pct"], "ED fell furthest in Recovery"
assert abs(post - pre) < 0.1, "respiratory illness back at its pre-pandemic level"
assert abs(by_phase.loc["Post-Pandemic", "readmission_30d_pct"] - by_phase.loc["Pre-Pandemic", "readmission_30d_pct"]) < 0.2

write("shock.json", {
    "by_phase": [{"phase": ph, **{m: r(by_phase.loc[ph, m], 2) for m in METRICS}} for ph in PHASES],
    "quarters": [{"quarter": q.year_quarter, "phase": q.pandemic_phase, "icu": r(q.icu_occupancy_pct), "ed": r(q.ed_4hr_pct), "respiratory": r(q.respiratory_illness_pct, 2)} for q in quarters.itertuples()],
    "ed_lowest": {"quarter": ed_low["year_quarter"], "ed": r(ed_low["ed_4hr_pct"])},
    "icu_by_country": [{"country": x.country_name, "who_region": x.who_region, "pre": r(x._3), "acute": r(x._4), "recovery": r(x.Recovery), "post": r(x._6), "change": r(x.change), "peak_phase": x.peak_phase} for x in icu.itertuples()],
    "icu_by_region": [{"who_region": k, **{ph: r(v[ph]) for ph in PHASES}} for k, v in icu_region.iterrows()],
    "ed_by_region": [{"who_region": k, **{ph: r(v[ph]) for ph in PHASES}} for k, v in ed_region.iterrows()],
})
