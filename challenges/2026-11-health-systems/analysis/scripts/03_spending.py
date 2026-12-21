"""Health spending per person: the United Kingdom against the EU member countries."""
from common import boot_ci, check_ci, ci_round, eu, load, r, uk, write

t = load()
p = t["perf"]
S = "health_spend_per_capita_usd"
uk_all, eu_all = uk(p)[S].mean(), eu(p)[S].mean()
uk_y, eu_y = uk(p).groupby("year")[S].mean(), eu(p).groupby("year")[S].mean()
per_eu = eu(p).groupby("country_name")[S].mean().sort_values()


def growth(s):
    return (s[2024] / s[2018]) ** (1 / 6) - 1


print(f"whole period: UK {uk_all:,.0f} EU {eu_all:,.0f} ratio {uk_all / eu_all:.3f}")
print((uk_y / eu_y).round(3).to_dict(), "growth UK", round(growth(uk_y) * 100, 2), "EU", round(growth(eu_y) * 100, 2))
print(per_eu.round(0).to_dict())
assert ((uk_y / eu_y) < 0.9).all(), "UK below the EU average every year"

spend_ci = boot_ci([uk(p), eu(p)], "system_code", lambda a, b: a[S].mean() / b[S].mean())
check_ci(spend_ci, uk_all / eu_all, "UK ÷ EU spending")
print("UK ÷ EU spending, 95% CI", [round(x, 3) for x in spend_ci])

write("spending.json", {
    "uk": r(uk_all, 0), "eu": r(eu_all, 0), "uk_to_eu": r(uk_all / eu_all, 3), "uk_to_eu_ci": ci_round(spend_ci, 3),
    "by_year": [{"year": int(y), "uk": r(uk_y[y], 0), "eu": r(eu_y[y], 0), "uk_to_eu": r(uk_y[y] / eu_y[y], 3)} for y in uk_y.index],
    "growth_pct_a_year": {"uk": r(growth(uk_y) * 100, 2), "eu": r(growth(eu_y) * 100, 2)},
    "eu_countries": [{"country": k, "spend": r(v, 0)} for k, v in per_eu.items()],
    "eu_below_uk": int((per_eu < uk_all).sum()),
})
