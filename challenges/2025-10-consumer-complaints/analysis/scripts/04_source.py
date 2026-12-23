"""Which columns are real: the invented company and response-time columns against the complaints themselves."""
import numpy as np
import pandas as pd
from scipy import stats

from common import COMPANIES, load, r, write

f = load()
co = pd.read_csv(COMPANIES).set_index("Company_ID_1081")


def linked(a, b):
    """Chi-square over its degrees of freedom: about 1 when two columns have nothing to do with each other."""
    x = stats.chi2_contingency(pd.crosstab(f[a], f[b]))
    return {"ratio": r(x[0] / x[2], 2), "p": float(x[1])}


f["slow"] = f["days"] > 15
f["channel"] = f["submitted_via"]
f["answer"] = f["company_response_to_consumer"]
tests = [
    {"name": "Company, product", "invented": True, **linked("company", "product")},
    {"name": "Company, state", "invented": True, **linked("company", "state")},
    {"name": "Company, answer", "invented": True, **linked("company", "answer")},
    {"name": "Company, lateness", "invented": True, **linked("company", "timely_response")},
    {"name": "Days, product", "invented": True, **linked("slow", "product")},
    {"name": "Days, lateness", "invented": True, **linked("slow", "timely_response")},
    {"name": "State, product", "invented": False, **linked("state", "product")},
    {"name": "Product, lateness", "invented": False, **linked("product", "timely_response")},
    {"name": "Channel, product", "invented": False, **linked("channel", "product")},
    {"name": "Product, answer", "invented": False, **linked("product", "answer")},
]
assert all((t["p"] > 0.01) == t["invented"] for t in tests), tests
n = f["company"].value_counts()
h = np.bincount(n.to_numpy(), minlength=100)
companies = [{"complaints": k, "companies": int(h[k]), "chance": r(stats.poisson.pmf(k, len(f) / len(n)) * len(n))} for k in range(30, 86)]
days = [{"day": int(k), "n": int(v)} for k, v in f["days"].value_counts().sort_index().items()]
mean_days = {k: r(q["days"].mean()) for k, q in f[f["timely_response"].notna()].groupby("timely_response")}
wait = (f["date_received"] - f["date_submitted"]).dt.days.mean()
write("source.json", {
    "tests": tests, "companies": companies, "days": days, "mean_days": mean_days, "company_count": len(n), "per_company": [int(n.min()), int(n.max())],
    "share_link": r(np.corrcoef(n.reindex(co.index), co["Market_Share_Percent"])[0, 1], 2),
    "match": {"rows": len(f), "wait": r(wait, 2), "timely": r(f["timely_response"].eq("Yes").mean() * 100), "first": str(f["date_submitted"].min().date()), "last": str(f["date_submitted"].max().date())},
})
print(*tests, mean_days, wait, n.min(), n.max(), sum(c["companies"] for c in companies), sep="\n")
