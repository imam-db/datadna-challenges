"""Accounts and cards that customers say were opened in their name by someone else."""
from common import LAST_MONTH, load, months, r, ratio, share, write

f = load()
m = months("2017-05", LAST_MONTH)
f = f[f["month"].isin(m)]
g = f[f["fraud"].notna()]
c = g.groupby(["month", "fraud"]).size().unstack(fill_value=0).reindex(m, fill_value=0)
monthly = [{"month": k, "account": int(v["account"]), "card": int(v["card"])} for k, v in c.iterrows()]

# Before: 2018 to 2021, four whole years. Now: from March 2022, when accounts jumped too (cards had from late 2021), to June 2023:
# July 2023 is lifted by news of the regulator's order (03_volume.py).
before, now = months("2018-01", "2021-12"), months("2022-03", "2023-06")
count = lambda q, ms: int(q["month"].isin(ms).sum())
rise = {k: {"before": r(count(q, before) / len(before)), "now": r(count(q, now) / len(now)), **ratio(count(q, now), len(now), count(q, before), len(before))}
        for k, q in (("all", g), ("account", g[g["fraud"] == "account"]), ("card", g[g["fraud"] == "card"]), ("other", f[f["fraud"].isna()]))}

# States: their share of these complaints over their share of every other complaint, in the same months.
n = f[f["month"].isin(now)]
states = []
for kind in ("account", "card"):
    a, b = n[n["fraud"] == kind]["state"].value_counts(), n[n["fraud"].isna()]["state"].value_counts()
    for s in a.index[a >= 20]:
        states.append({"kind": kind, "state": s, "n": int(a[s]), "pct": r(a[s] / a.sum() * 100), "other_pct": r(b[s] / b.sum() * 100), **ratio(a[s], a.sum(), b[s], b.sum())})
states.sort(key=lambda s: -s["times"])

d = n[n["closed"]]
answers = {k: {"money": share(q["money"]), "fixed": share(q["fixed"]), "none": share(~q["money"] & ~q["fixed"])}
           for k, q in (("account", d[d["fraud"] == "account"]), ("card", d[d["fraud"] == "card"]), ("other", d[d["fraud"].isna()]))}
yearly = {int(k): int(v) for k, v in g.groupby("year").size().items()}
write("fraud.json", {"monthly": monthly, "rise": rise, "states": states, "answers": answers, "yearly": yearly, "months_now": len(now), "share_now": share(n["fraud"].notna())})
print(yearly, rise, answers, share(n["fraud"].notna()), *[s for s in states if s["times"] > 1.9], sep="\n")
