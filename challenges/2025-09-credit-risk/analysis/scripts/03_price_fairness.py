"""Does interest pay for the losses, and which good borrowers would the cut-offs refuse?"""
import numpy as np
import pandas as pd

from common import GRADES, load, profiles, r, share, write

f = load()
y = f["default"]
narrow = pd.Series(np.logical_or.reduce(list(profiles(f).values())), index=f.index)
blunt = f["low_grade"] | f["share"].gt(0.30)

# Interest a loan must pay in one year so that the loans that are repaid cover those that are not:
# default * lost / (1 - default). `lost` is the share of a defaulted loan that never comes back; the file has no recoveries.
LOST = 0.6


def needed(m, lost=LOST):
    p = y[m].mean()
    return r(p * lost / (1 - p) * 100)


price = []
for g in GRADES:
    a = f["grade"].eq(g)
    b = a & ~narrow
    price.append({"grade": g, "rate": r(f.loc[a, "rate"].mean()), "rate_after": r(f.loc[b, "rate"].mean()), "before": share(y[a]), "after": share(y[b]), "need_before": needed(a), "need_after": needed(b),
                  "need_before_40": needed(a, 0.4), "need_after_40": needed(b, 0.4), "need_after_80": needed(b, 0.8)})

good, refused = f[~y], blunt[~y]
bands = pd.cut(f["income"], [0, 20_000, 35_000, 50_000, 75_000, np.inf], right=False, labels=["Under $20,000", "$20,000–34,999", "$35,000–49,999", "$50,000–74,999", "$75,000 or more"])
homes = [{"name": n, **share(refused[good["home"].eq(k)]), "default": share(y[f["home"].eq(k)])} for k, n in (("OWN", "Own outright"), ("MORTGAGE", "Mortgage"), ("RENT", "Rent"))]
incomes = [{"name": b, **share(refused[bands[~y].eq(b)]), "default": share(y[bands.eq(b)])} for b in bands.cat.categories]
past = [{"grade": g, "no": share(y[f["grade"].eq(g) & f["past"].eq("N")]), "yes": share(y[f["grade"].eq(g) & f["past"].eq("Y")])} for g in "CDEF"]
write("price.json", {"lost": LOST * 100, "grades": price})
write("fairness.json", {
    "homes": homes, "incomes": incomes, "past": past, "past_all": {"no": share(y[f["past"].eq("N")]), "yes": share(y[f["past"].eq("Y")])},
    "past_ab": int((f["past"].eq("Y") & f["grade"].isin(["A", "B"])).sum()), "owners_refused": share(y[f["owns"] & blunt]),
})
