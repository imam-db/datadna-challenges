"""Space: arrivals by month, animals in care, stays, and how few animals use most of the kennel days. Plus data checks."""
import numpy as np
import pandas as pd

from common import NOT_OUTCOMES, RECENT, YEARS, load, load_all, r, write

f, k = load_all(), load()
f = f[f.intake_date.dt.year >= 2017]
pets = f[f.animal_type.isin(["CAT", "DOG"])]
full = pets[pets.intake_date.dt.year <= 2024]
arrivals = [{"month": m, **{a.lower(): r(((full.animal_type == a) & (full.intake_date.dt.month == m)).sum() / 8) for a in ("CAT", "DOG")}, "kittens": r(((full.animal_type == "CAT") & (full.age == "Under 8 weeks") & (full.intake_date.dt.month == m)).sum() / 8)} for m in range(1, 13)]
end = pd.Timestamp("2025-11-26")
care = []
for d in pd.date_range("2018-01-01", end, freq="MS"):
    here = pets[(pets.intake_date <= d) & (pets.outcome_date.isna() | (pets.outcome_date > d))]
    care.append({"month": d.strftime("%Y-%m"), "cat": int((here.animal_type == "CAT").sum()), "dog": int((here.animal_type == "DOG").sum())})
stay = {}
for a in ("CAT", "DOG"):
    g = k[(k.animal_type == a) & k.year.isin(RECENT)]
    s = np.sort(g.days.to_numpy())[::-1]
    long = g[g.days >= 60]
    stay[a.lower()] = {"n": int(len(s)), "median": r(np.median(s), 0), "mean": r(s.mean()), "top10_share": r(s[: len(s) // 10].sum() / s.sum() * 100), "over60": int(len(long)), "over60_pct": r(len(long) / len(g) * 100), "over60_days": r(long.days.sum() / g.days.sum() * 100),
        "curve": [{"top": p, "days": r(s[: round(len(s) * p / 100)].sum() / s.sum() * 100)} for p in range(0, 101, 5)],
        "ages": [{"age": x, "n": int(len(h)), "over60": r((h.days >= 60).mean() * 100), "share": r(h[h.days >= 60].days.sum() / g.days.sum() * 100)} for x, h in g.groupby("age")]}
adopt = [{"year": y, **{a.lower(): {"n": int(len(h)), "median": r(h.days.median(), 0), "p90": r(h.days.quantile(.9), 0)} for a in ("CAT", "DOG") for h in [k[(k.animal_type == a) & (k.year == y) & (k.outcome_type == "ADOPTION")]]}} for y in YEARS]
weekday = {a.lower(): [r((full[full.animal_type == a].intake_date.dt.dayofweek == d).mean() * 100) for d in range(7)] for a in ("CAT", "DOG")}
ga = load_all()
quality = {"rows": int(len(ga)), "animals": int(ga.animal_id.nunique()), "before_2017": int((ga.intake_date.dt.year < 2017).sum()), "in_care": int(ga.outcome_type.isna().sum()),
    "not_outcomes": {t: int((ga.outcome_type == t).sum()) for t in NOT_OUTCOMES}, "used": int(len(k)), "pets": int(k.animal_type.isin(["CAT", "DOG"]).sum()),
    "born_after": int((ga.age_days < 0).sum()), "no_dob": int(ga.dob.isna().sum()), "same_day_twice": int(ga.duplicated(["animal_id", "intake_date"]).sum()), "flag_dead_vs_type": int((~ga.was_outcome_alive.astype(bool)).sum()),
    "wild_live": r(k[k.animal_type == "WILD"].live.mean() * 100), "wild": int((k.animal_type == "WILD").sum()), "last": str(ga.intake_date.max().date())}
s = k[(k.animal_type == "DOG") & k.intake_type.eq("STRAY")]
fx = s.sex.isin(["Neutered", "Spayed"])
quality["fixed_home_early"] = r((s[fx & (s.year <= 2019)].outcome_type == "RETURN TO OWNER").mean() * 100)
quality["fixed_home_recent"] = r((s[fx & s.year.isin(RECENT)].outcome_type == "RETURN TO OWNER").mean() * 100)
placed = k[k.outcome_type.isin(["ADOPTION", "FOSTER TO ADOPT", "HOMEFIRST"])].groupby("year").size()
quality["adoptions"] = {str(y): int(n) for y, n in placed.items()}
write("space.json", {"arrivals": arrivals, "care": care, "stay": stay, "adopt": adopt, "weekday": weekday, "quality": quality})
print(*arrivals, sep="\n"); print([(c["month"], c["cat"], c["dog"]) for c in care[::3]]); print({a: {q: v for q, v in s.items() if q != "curve"} for a, s in stay.items()}); print(*adopt, sep="\n"); print(weekday, quality)
