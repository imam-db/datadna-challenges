"""Cats: live release by year, young kittens by year, month and age, and adult cats like for like."""
import numpy as np
import pandas as pd

from common import RECENT, SEED, by_year, like_for_like, load, r, share, write

k = load()
cats, dogs = k[k.animal_type == "CAT"], k[k.animal_type == "DOG"]
kit = cats[cats.age == "Under 8 weeks"].copy()
adult = cats[cats.age.isin(["1 to 2 years", "3 to 7 years", "8 years and over"])]

under = kit[(kit.outcome_type == "EUTHANASIA") & (kit.outcome_subtype == "UNDRAGE/WT")].groupby("year").size()
euth = kit[kit.outcome_type == "EUTHANASIA"].groupby("year").size()
kitten_year = [{**x, "underage": int(under.get(x["year"], 0)), "euthanised": int(euth.get(x["year"], 0))} for x in by_year(kit, "live")]
before, after = share(kit[kit.year <= 2018].live), share(kit[kit.year >= 2021].live)

late = kit[kit.intake_date.dt.year >= 2021].copy()
late["month"] = late.intake_date.dt.month
late["week"] = np.minimum(late.age_days // 7, 7)
late["season"] = np.select([late.month.between(3, 6), late.month.between(7, 11)], ["spring", "late"], "winter")
months = [{"month": int(m), **share(g.live)} for m, g in late.groupby("month")]
season = {s: share(g.live) for s, g in late.groupby("season")}
weeks = [{"week": int(w), "spring": share(g[g.season == "spring"].live), "late": share(g[g.season == "late"].live)} for w, g in late.groupby("week")]
by_season_year = [{"year": int(y), "spring": share(g[g.season == "spring"].live), "late": share(g[g.season == "late"].live)} for y, g in late.groupby(late.intake_date.dt.year)]

# Extra lives if kittens arriving July to November did as well as spring kittens of the same age in weeks and condition.
late["cell"] = late.week.astype(int).astype(str) + "|" + late.condition


def extra(d):
    s, l = d[d.season == "spring"], d[d.season == "late"]
    want = l.cell.map(s.groupby("cell").live.mean()).astype(float)
    return float((want - l.live.astype(float))[want.notna()].sum()) / 5


rng = np.random.default_rng(SEED)
boot = [extra(late.iloc[rng.integers(0, len(late), len(late))]) for _ in range(1000)]
gain = {"per_year": r(extra(late)), "ci": [r(x) for x in np.percentile(boot, [2.5, 97.5])], "late_kittens_per_year": r(len(late[late.season == "late"]) / 5)}

sick = adult.condition.isin(["Ill or injured", "Severely ill or injured"])
adults = {
    "raw": by_year(adult, "live"), "adjusted": like_for_like(adult, "live", ["condition", "age"]),
    "sick": by_year(adult.assign(sick=sick), "sick"),
    "condition": [{"condition": c, "early": share(g[g.year <= 2019].live), "recent": share(g[g.year.isin(RECENT)].live)} for c, g in adult.groupby("condition") if c != "Underage"],
}
d = cats[cats.year.isin(RECENT) & ~cats.live]
deaths = {"total": int(len(d)), "groups": {a: int((d.age == a).sum()) for a in d.age.unique()}, "sick_adults": int((d.index.isin(adult[sick].index)).sum())}
out = {"cats": by_year(cats, "live"), "dogs": by_year(dogs, "live"), "all": by_year(k, "live"), "kittens": kitten_year, "before": before, "after": after,
       "months": months, "season": season, "weeks": weeks, "season_year": by_season_year, "gain": gain, "adults": adults, "deaths": deaths}
write("cats.json", out)
for n in ("cats", "dogs", "all", "kittens"): print(n, [(x["year"], x["pct"], *([x["underage"]] if n == "kittens" else [])) for x in out[n]])
print(before, after); print(*months, sep="\n"); print(season); print(gain)
for x in weeks: print(x["week"], x["spring"], x["late"])
for x in by_season_year: print(x)
for a in ("raw", "adjusted", "sick"): print(a, [(x["year"], x["pct"], x["ci"]) for x in adults[a]])
print(*adults["condition"], sep="\n"); print(deaths)
