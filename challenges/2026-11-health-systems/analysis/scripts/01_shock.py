"""The pandemic shock in acute care: ICU occupancy, ED 4-hour performance, respiratory illness, excess deaths."""
from common import PHASES, boot_ci, check_ci, ci_round, load, r, write

t = load()
p = t["perf"]
METRICS = ["icu_occupancy_pct", "ed_4hr_pct", "respiratory_illness_pct", "excess_mortality_per_100k", "readmission_30d_pct", "avg_length_of_stay_days", "beds_per_1000"]

by_phase = p.groupby("pandemic_phase")[METRICS].mean().reindex(PHASES)
print(by_phase.round(2).T)

quarters = p.groupby(["date_id", "year_quarter", "pandemic_phase"])[["icu_occupancy_pct", "ed_4hr_pct", "respiratory_illness_pct", "excess_mortality_per_100k"]].mean().reset_index().sort_values("date_id")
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

# Excess deaths: how long the shock lasted. Can be negative (fewer deaths than the 2015-2019 expected level).
ex = p.groupby(["country_name", "who_region", "pandemic_phase"])["excess_mortality_per_100k"].mean().unstack()[PHASES].reset_index()
ex.columns = ["country", "who_region", "pre", "acute", "recovery", "post"]
ex = ex.sort_values("post")
post_q = quarters[quarters["pandemic_phase"].eq("Post-Pandemic")]
ex_peak = quarters.loc[quarters["excess_mortality_per_100k"].idxmax()]
still_above = int((ex["post"] > 0).sum())
print(f"excess deaths: peak {ex_peak['year_quarter']} {ex_peak['excess_mortality_per_100k']:.1f}; post-pandemic quarters",
      post_q.set_index("year_quarter")["excess_mortality_per_100k"].round(1).to_dict(), f"; {still_above} of 32 countries above zero post-pandemic")
print(ex.round(1).to_string(index=False))

# Slow-moving measures by calendar year: beds and all-cause deaths per 1,000.
slow = p.groupby("year")[["beds_per_1000", "mortality_per_1000"]].mean()
print(slow.round(2))
assert (slow["beds_per_1000"].diff().dropna() < 0).all(), "beds fall every year"

# Checks on the reading in the findings.
assert by_phase.loc["Post-Pandemic", "excess_mortality_per_100k"] > 5, "excess deaths still elevated post-pandemic"
assert post_q["excess_mortality_per_100k"].iloc[-1] < post_q["excess_mortality_per_100k"].iloc[0], "and falling through 2023-2024"
assert by_phase.loc["Recovery", "ed_4hr_pct"] < by_phase.loc["Acute Pandemic", "ed_4hr_pct"], "ED fell furthest in Recovery"
assert abs(post - pre) < 0.1, "respiratory illness back at its pre-pandemic level"
assert abs(by_phase.loc["Post-Pandemic", "readmission_30d_pct"] - by_phase.loc["Pre-Pandemic", "readmission_30d_pct"]) < 0.2

# 95% intervals, resampling whole countries: the ED gap after the pandemic and the excess deaths that remain.
def ed_gap(x):
    return x.loc[x["pandemic_phase"].eq("Post-Pandemic"), "ed_4hr_pct"].mean() - x.loc[x["pandemic_phase"].eq("Pre-Pandemic"), "ed_4hr_pct"].mean()


def excess_post(x):
    return x.loc[x["pandemic_phase"].eq("Post-Pandemic"), "excess_mortality_per_100k"].mean()


gap, exc = ed_gap(p), excess_post(p)
gap_ci, exc_ci = boot_ci(p, "country_name", ed_gap), boot_ci(p, "country_name", excess_post)
check_ci(gap_ci, gap, "ED gap"); check_ci(exc_ci, exc, "excess deaths")
print(f"ED gap {gap:.1f} pts, 95% CI {gap_ci[0]:.1f} to {gap_ci[1]:.1f}; excess Post {exc:.1f}, 95% CI {exc_ci[0]:.1f} to {exc_ci[1]:.1f}")

write("shock.json", {
    "intervals": {"ed_gap_post_pre": {"value": r(gap), "ci": ci_round(gap_ci)}, "excess_post": {"value": r(exc), "ci": ci_round(exc_ci)}},
    "by_phase": [{"phase": ph, **{m: r(by_phase.loc[ph, m], 2) for m in METRICS}} for ph in PHASES],
    "quarters": [{"quarter": q.year_quarter, "phase": q.pandemic_phase, "icu": r(q.icu_occupancy_pct), "ed": r(q.ed_4hr_pct), "respiratory": r(q.respiratory_illness_pct, 2), "excess": r(q.excess_mortality_per_100k)} for q in quarters.itertuples()],
    "slow_by_year": [{"year": int(y), "beds": r(v.beds_per_1000, 2), "mortality": r(v.mortality_per_1000, 2)} for y, v in slow.iterrows()],
    "excess_peak": {"quarter": ex_peak["year_quarter"], "excess": r(ex_peak["excess_mortality_per_100k"])},
    "excess_still_above": still_above,
    "excess_by_country": [{"country": x.country, "who_region": x.who_region, "pre": r(x.pre), "acute": r(x.acute), "recovery": r(x.recovery), "post": r(x.post)} for x in ex.itertuples()],
    "ed_lowest": {"quarter": ed_low["year_quarter"], "ed": r(ed_low["ed_4hr_pct"])},
    "icu_by_country": [{"country": x.country_name, "who_region": x.who_region, "pre": r(x._3), "acute": r(x._4), "recovery": r(x.Recovery), "post": r(x._6), "change": r(x.change), "peak_phase": x.peak_phase} for x in icu.itertuples()],
    "icu_by_region": [{"who_region": k, **{ph: r(v[ph]) for ph in PHASES}} for k, v in icu_region.iterrows()],
    "ed_by_region": [{"who_region": k, **{ph: r(v[ph]) for ph in PHASES}} for k, v in ed_region.iterrows()],
})
