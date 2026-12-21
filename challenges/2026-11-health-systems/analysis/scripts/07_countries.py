"""One country at a time: the key measures per country, for the dashboard's Countries tab.

The brief asks to look at countries, not only the overall average. Everything here is the mean of the
country's own rows, beside the same measure for all regions and for the EU members.
"""
from common import PHASES, eu, load, r, write

t = load()
p, w = t["perf"], t["work"]
PERF = {"icu": "icu_occupancy_pct", "ed": "ed_4hr_pct", "excess": "excess_mortality_per_100k", "respiratory": "respiratory_illness_pct"}
YEARLY = {"wait": "elective_wait_weeks", "spend": "health_spend_per_capita_usd"}
WORK = {"burnout": "burnout_index", "vacancy": "vacancy_rate_pct"}


def profile(perf, work):
    """Phase, year and survey-year means of one cut (a country, all regions or the EU)."""
    ph = perf.groupby("pandemic_phase")[list(PERF.values())].mean().reindex(PHASES)
    yr = perf.groupby("year")[list(YEARLY.values())].mean()
    sv = work.groupby("survey_year")[list(WORK.values())].mean()
    q = perf.groupby("date_id")["excess_mortality_per_100k"].mean().sort_index()
    return {
        "phases": [{"phase": k, **{n: r(ph.loc[k, c], 2) for n, c in PERF.items()}} for k in PHASES],
        "years": [{"year": int(y), "wait": r(yr.loc[y, YEARLY["wait"]], 2), "spend": r(yr.loc[y, YEARLY["spend"]], 0),
                   "burnout": r(sv.loc[y, WORK["burnout"]], 1), "vacancy": r(sv.loc[y, WORK["vacancy"]], 2)} for y in yr.index],
        "excess_quarters": [r(v, 1) for v in q.values],
    }


def summary(prof):
    """The handful of numbers in the country table."""
    ph = {x["phase"]: x for x in prof["phases"]}
    yr = {x["year"]: x for x in prof["years"]}
    return {
        "icu_change": r(ph["Acute Pandemic"]["icu"] - ph["Pre-Pandemic"]["icu"], 1),
        "ed_recovery": r(ph["Recovery"]["ed"], 1),
        "ed_post_gap": r(ph["Post-Pandemic"]["ed"] - ph["Pre-Pandemic"]["ed"], 1),
        "excess_post": r(ph["Post-Pandemic"]["excess"], 1),
        "wait_2021_2019": r(yr[2021]["wait"] / yr[2019]["wait"], 2),
        "wait_2024_2019": r(yr[2024]["wait"] / yr[2019]["wait"], 2),
        "spend": r(sum(x["spend"] for x in prof["years"]) / len(prof["years"]), 0),
        "vacancy": r(sum(x["vacancy"] for x in prof["years"]) / len(prof["years"]), 2),
        "burnout_2024": yr[2024]["burnout"],
    }


countries = []
info = t["country"].set_index("country_name")
for name in sorted(p["country_name"].unique()):
    prof = profile(p[p["country_name"].eq(name)], w[w["country_name"].eq(name)])
    c = info.loc[name]
    countries.append({"country": name, "who_region": c.who_region, "income_group": c.income_group, "model": c.healthcare_model,
                      "eu": bool(c.is_eu_member), "regions": int(t["system"]["country_id"].eq(c.country_id).sum()), **prof, "summary": summary(prof)})

all_prof, eu_prof = profile(p, w), profile(eu(p), eu(w))
quarters = p.drop_duplicates("date_id").sort_values("date_id")["year_quarter"].tolist()

uk = next(c for c in countries if c["country"] == "United Kingdom")
print("United Kingdom:", uk["summary"])
print("all regions:", summary(all_prof))
# Checks: these must agree with the other scripts' numbers.
assert len(countries) == 32 and len(quarters) == 28
assert uk["summary"]["wait_2024_2019"] == 1.99, uk["summary"]["wait_2024_2019"]
assert summary(all_prof)["wait_2021_2019"] == 1.88
assert uk["summary"]["excess_post"] == 15.1

write("countries.json", {"quarters": quarters, "all": {**all_prof, "summary": summary(all_prof)}, "eu": {**eu_prof, "summary": summary(eu_prof)}, "countries": countries})
