"""Which columns say something about default, and what the file is."""
import pandas as pd
from scipy import stats

from common import ADDED, load, r, share, write

f = load()
y = f["default"]
KEPT = {"share": "Loan to income", "past": "Past default", "rate": "Interest rate", "grade": "Grade", "income": "Income", "home": "Home", "amount": "Loan amount", "purpose": "Purpose", "job_years": "Years in job", "age": "Age"}


def link(c):
    """Chi-square over its degrees of freedom: about 1 when a column says nothing about default. Also the lowest and highest default rate of its groups."""
    d = f[c] if f[c].dtype == object or f[c].nunique() < 12 else pd.qcut(f[c], 5, duplicates="drop")
    t = pd.crosstab(d, y)
    t = t[t.sum(axis=1) >= 20]
    x = stats.chi2_contingency(t, correction=False)
    s = (t[True] / t.sum(axis=1) * 100)[t.sum(axis=1) >= 300]
    return {"ratio": r(x[0] / x[2]), "p": float(x[1]), "low": r(s.min()), "high": r(s.max())}


cols = [{"name": n, "added": False, **link(c)} for c, n in KEPT.items()] + [{"name": n, "added": True, **link(c)} for c, n in ADDED.items()]
# Ten columns are tested, so a smallest p of about 0.03 is what chance gives.
assert all(c["p"] < 1e-4 if not c["added"] else c["p"] > 0.01 for c in cols), cols
groups = [{"column": ADDED[c], "value": str(k), **share(g)} for c in ("country", "gender", "employment_type", "past_delinquencies") for k, g in y.groupby(f[c]) if len(g) >= 300]
PUBLIC = ["age", "income", "home", "job_years", "purpose", "grade", "amount", "rate", "default", "share", "past", "cb_person_cred_hist_length"]
write("columns.json", {
    "columns": cols, "groups": groups, "rows": len(f), "missing_rate": int(f["rate"].isna().sum()), "missing_job": int(f["job_years"].isna().sum()), "repeats": int(f.duplicated(PUBLIC).sum()),
    "odd_age": int(f["age"].gt(90).sum()), "odd_job": int(f["job_years"].gt(60).sum()), "smallest_p": r(min(c["p"] for c in cols if c["added"]), 3),
})
