"""Dogs: strays returned to their owner, by year and like for like, how fast, and what replaced it; dogs put down for behaviour."""
import numpy as np
import pandas as pd

from common import RECENT, SEED, by_year, like_for_like, load, r, share, write

k = load()
dogs = k[k.animal_type == "DOG"].copy()
st = dogs[dogs.intake_type == "STRAY"].copy()
st["home"] = st.outcome_type == "RETURN TO OWNER"
st["adopted"] = st.outcome_type.isin(["ADOPTION", "FOSTER TO ADOPT", "HOMEFIRST"])
st["transfer"] = st.outcome_type == "TRANSFER"
st["rescue"] = st.outcome_type.isin(["RESCUE", "RETURN TO RESCUE", "TRANSPORT"])
early, recent = st[st.year <= 2019], st[st.year.isin(RECENT)]
mix = lambda col: [{"group": g, "early_mix": r((early[col] == g).mean() * 100), "recent_mix": r((recent[col] == g).mean() * 100), "early": share(early[early[col] == g].home), "recent": share(recent[recent[col] == g].home)} for g in st[col].value_counts().index if (early[col] == g).sum() > 50 and (recent[col] == g).sum() > 50]
steps = []
for cells in (["age"], ["age", "found"], ["age", "found", "condition"]):
    a = like_for_like(st, "home", cells, reps=300)
    steps.append({"cells": cells, "years": a})


def same_mix(d):
    """Fall in the share going home between the two periods, as recorded and with the mix of age, finder and condition held equal."""
    c = pd.factorize(d.age + "|" + d.found + "|" + d.condition)[0]
    p, h = d.year.ge(RECENT[0]).to_numpy(int), d.home.to_numpy(float)
    n, s = (np.bincount(p * (c.max() + 1) + c, weights=w, minlength=2 * (c.max() + 1)).reshape(2, -1) for w in (None, h))
    both = (n > 0).all(axis=0)
    w = n.sum(axis=0) * both
    rate = np.where(both, s / np.maximum(n, 1), 0) @ (w / w.sum()) * 100
    return s.sum(axis=1)[1] / n.sum(axis=1)[1] * 100 - s.sum(axis=1)[0] / n.sum(axis=1)[0] * 100, rate[1] - rate[0]


two = st[(st.year <= 2019) | st.year.isin(RECENT)]
rng = np.random.default_rng(SEED)
boot = np.array([same_mix(two.iloc[rng.integers(0, len(two), len(two))]) for _ in range(1000)])
raw_fall, mix_fall = same_mix(two)
fall = {"raw": r(raw_fall), "raw_ci": [r(x) for x in np.percentile(boot[:, 0], [2.5, 97.5])], "same_mix": r(mix_fall), "same_mix_ci": [r(x) for x in np.percentile(boot[:, 1], [2.5, 97.5])]}
home = recent[recent.home]
other = recent[~recent.home & recent.live]
n_year = len(recent) / 3
out = {
    "raw": by_year(st, "home"), "adjusted": like_for_like(st, "home", ["age", "found", "condition"]), "live": by_year(st, "live"),
    "adjusted_live": like_for_like(dogs, "live", ["condition", "age"]), "raw_live": by_year(dogs, "live"),
    "ways": {n: by_year(st, n) for n in ("home", "adopted", "transfer", "rescue")},
    "fall": fall, "early": share(early.home), "recent": share(recent.home), "age": mix("age"), "found": mix("found"), "condition": mix("condition"),
    "speed": {"within_1": r((home.days <= 1).mean() * 100), "within_3": r((home.days <= 3).mean() * 100), "mean": r(home.days.mean()), "median": r(home.days.median(), 0), "other_mean": r(other.days.mean()), "other_median": r(other.days.median(), 0)},
    "per_100": {"dogs": 100, "kennel_days": r(100 * (other.days.mean() - home.days.mean()), 0), "ten_points_per_year": r(n_year * .1, 0), "strays_per_year": r(n_year, 0)},
    "behaviour": [{"year": int(y), "behaviour": int(g.outcome_subtype.isin(["BEH SEVERE", "BEH MODERA", "BEH MILD", "AGGRESSIVE"]).sum()), "n": int(len(g))} for y, g in dogs[dogs.outcome_type == "EUTHANASIA"].groupby("year")],
}
write("dogs.json", out)
for a in ("raw", "adjusted", "live", "raw_live", "adjusted_live"): print(a, [(x["year"], x["pct"], x["ci"]) for x in out[a]])
for s in steps: print(s["cells"], [x["pct"] for x in s["years"]])
for n, w in out["ways"].items(): print(n, [x["pct"] for x in w])
print(fall)
print(out["early"], out["recent"], out["speed"], out["per_100"], out["behaviour"])
for c in ("age", "found", "condition"): print(*out[c], sep="\n")
