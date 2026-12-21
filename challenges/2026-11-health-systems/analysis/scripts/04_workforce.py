"""The workforce under strain: burnout, vacancies, and the United Kingdom against its peers."""
import numpy as np

from common import boot_ci, check_ci, ci_round, eu, load, other_high_income, r, uk, write

t = load()
w = t["work"]
COLS = ["burnout_index", "vacancy_rate_pct", "doctors_per_1000", "nurses_per_1000", "international_recruit_pct"]
by_year = w.groupby("survey_year")[COLS].mean()
peak = int(by_year["burnout_index"].idxmax())
rising = bool((by_year.loc[:peak, "burnout_index"].diff().dropna() > 0).all())
print(by_year.round(2), "\npeak", peak, "rising every year to peak:", rising)

# Where the burnout-vacancy link lives: pooled, within countries (country means removed), between country averages.
pooled = w["burnout_index"].corr(w["vacancy_rate_pct"])
dm = w.assign(b=w["burnout_index"] - w.groupby("country_name")["burnout_index"].transform("mean"),
              v=w["vacancy_rate_pct"] - w.groupby("country_name")["vacancy_rate_pct"].transform("mean"))
within = dm["b"].corr(dm["v"])
cm = w.groupby("country_name")[["burnout_index", "vacancy_rate_pct"]].mean()
between = cm["burnout_index"].corr(cm["vacancy_rate_pct"])
fit = np.polyfit(w["burnout_index"], w["vacancy_rate_pct"], 1)
print(f"r pooled {pooled:.2f}, within countries {within:.2f}, between country averages {between:.2f}; vacancy {fit[0]:+.2f} pts per burnout point")

uk_v, eu_v = uk(w)["vacancy_rate_pct"].mean(), eu(w)["vacancy_rate_pct"].mean()
uk_vy, eu_vy = uk(w).groupby("survey_year")["vacancy_rate_pct"].mean(), eu(w).groupby("survey_year")["vacancy_rate_pct"].mean()
uk_b, hi_b = uk(w).groupby("survey_year")["burnout_index"].mean(), other_high_income(w).groupby("survey_year")["burnout_index"].mean()
print(f"vacancy UK {uk_v:.2f} EU {eu_v:.2f} ratio {uk_v / eu_v:.2f}; burnout 2022→2024 UK {uk_b[2024] - uk_b[2022]:+.1f}, other high income {hi_b[2024] - hi_b[2022]:+.1f}")

# 95% intervals. Region-years repeat within a country, so the correlations resample whole countries;
# the UK ÷ EU vacancy ratio resamples regions within each.
def within_r(x):
    b = x["burnout_index"] - x.groupby("country_name")["burnout_index"].transform("mean")
    v = x["vacancy_rate_pct"] - x.groupby("country_name")["vacancy_rate_pct"].transform("mean")
    return b.corr(v)


pooled_ci = boot_ci(w, "country_name", lambda x: x["burnout_index"].corr(x["vacancy_rate_pct"]))
within_ci = boot_ci(w, "country_name", within_r)
vac_ci = boot_ci([uk(w), eu(w)], "system_code", lambda a, b: a["vacancy_rate_pct"].mean() / b["vacancy_rate_pct"].mean())
check_ci(pooled_ci, pooled, "pooled r"); check_ci(within_ci, within, "within r"); check_ci(vac_ci, uk_v / eu_v, "vacancy ratio")
print("95% CI pooled", [round(x, 2) for x in pooled_ci], "within", [round(x, 2) for x in within_ci], "vacancy ratio", [round(x, 2) for x in vac_ci])

assert peak == 2022 and rising
assert 0.4 < pooled < 0.75 and within > pooled > between
assert (uk_b[2024] - uk_b[2022]) > (hi_b[2024] - hi_b[2022]), "UK burnout fell less than the other high-income countries"

write("workforce.json", {
    "by_year": [{"year": int(y), **{k: r(v[k], 2) for k in COLS}} for y, v in by_year.iterrows()],
    "burnout_peak": {"year": peak, "burnout": r(by_year.loc[peak, "burnout_index"]), "rising_every_year": rising},
    "corr": {"pooled": r(pooled, 2), "within_countries": r(within, 2), "pooled_ci": ci_round(pooled_ci, 2), "within_countries_ci": ci_round(within_ci, 2), "between_countries": r(between, 2), "r_squared": r(pooled ** 2, 2),
             "vacancy_per_burnout_point": r(fit[0], 3), "intercept": r(fit[1], 2), "points": int(len(w))},
    "points": [{"code": x.system_code, "country": x.country_name, "year": int(x.survey_year), "burnout": r(x.burnout_index), "vacancy": r(x.vacancy_rate_pct)}
               for x in w.itertuples()],
    "uk_eu_vacancy": {"uk": r(uk_v, 2), "eu": r(eu_v, 2), "ratio": r(uk_v / eu_v, 2), "ratio_ci": ci_round(vac_ci, 2),
                      "by_year": [{"year": int(y), "uk": r(uk_vy[y]), "eu": r(eu_vy[y]), "uk_to_eu": r(uk_vy[y] / eu_vy[y], 2)} for y in uk_vy.index]},
    "burnout_uk_other_hi": [{"year": int(y), "uk": r(uk_b[y]), "other_high_income": r(hi_b[y])} for y in uk_b.index],
    "burnout_change_2022_2024": {"uk": r(uk_b[2024] - uk_b[2022]), "other_high_income": r(hi_b[2024] - hi_b[2022])},
})
